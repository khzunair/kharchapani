import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../../../database/prisma.service';
import { WalletService } from '../../wallet/wallet.service';

interface BillPaymentJobData {
  billId: string;
  amount: string;
  familyId: string;
  jobId: string;
}

@Processor('bill-payments')
export class BillPaymentProcessor extends WorkerHost {
  private readonly logger = new Logger(BillPaymentProcessor.name);

  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
  ) {
    super();
  }

  async process(job: Job<BillPaymentJobData>) {
    const { billId, amount, familyId, jobId } = job.data;
    this.logger.log(`Processing bill payment: billId=${billId}, amount=${amount}`);

    let payoutJob = await this.prisma.payoutJob.findUnique({
      where: { id: jobId },
    });

    if (!payoutJob) {
      throw new Error(`PayoutJob ${jobId} not found`);
    }

    try {
      // Update job status to PROCESSING
      await this.prisma.payoutJob.update({
        where: { id: jobId },
        data: { status: 'PROCESSING' as const },
      });

      // Deduct from wallet
      const idempotencyKey = `bill-payment:${billId}:${jobId}`;
      await this.walletService.deductExpense(
        familyId,
        amount as any,
        billId,
        idempotencyKey,
      );

      // Mark job as completed
      payoutJob = await this.prisma.payoutJob.update({
        where: { id: jobId },
        data: {
          status: 'COMPLETED' as const,
          processedAt: new Date(),
        },
      });

      this.logger.log(`Bill payment completed: jobId=${jobId}`);
      return { success: true, payoutJob };
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      const attempt = payoutJob.attempts + 1;
      const isMaxAttemptsReached = attempt >= payoutJob.maxAttempts;

      this.logger.error(
        `Bill payment failed (attempt ${attempt}/${payoutJob.maxAttempts}): ${error.message}`,
      );

      if (isMaxAttemptsReached) {
        await this.prisma.payoutJob.update({
          where: { id: jobId },
          data: {
            status: 'FAILED' as const,
            attempts: attempt,
            error: error.message,
          },
        });

        this.logger.error(`Bill payment job failed permanently: jobId=${jobId}`);
        throw error;
      } else {
        await this.prisma.payoutJob.update({
          where: { id: jobId },
          data: {
            status: 'RETRYING' as const,
            attempts: attempt,
          },
        });

        throw error;
      }
    }
  }
}
