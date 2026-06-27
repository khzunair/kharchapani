import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(
    @InjectQueue('bill-payments') private billPaymentQueue: Queue,
    private prisma: PrismaService,
  ) {}

  async queueBillPayment(billId: string, amount: string, familyId: string) {
    // Create PayoutJob record
    const payoutJob = await this.prisma.payoutJob.create({
      data: {
        billId,
        amount: amount as any,
        familyId,
        status: 'QUEUED' as const,
      },
    });

    // Add to queue with retry logic
    await this.billPaymentQueue.add(
      'process-payment',
      {
        billId,
        amount,
        familyId,
        jobId: payoutJob.id,
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      },
    );

    this.logger.log(`Bill payment queued: billId=${billId}, jobId=${payoutJob.id}`);
    return payoutJob;
  }

  async getJobStatus(jobId: string) {
    return this.prisma.payoutJob.findUnique({
      where: { id: jobId },
    });
  }
}
