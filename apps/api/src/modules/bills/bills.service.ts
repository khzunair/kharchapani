import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateBillDto } from './dto/create-bill.dto';
import { QueueService } from '../queue/queue.service';

@Injectable()
export class BillsService {
  private readonly logger = new Logger(BillsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
  ) {}

  async list(familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    this.logger.log(`Listing bills for family ${familyId}`);
    const bills = await this.prisma.bill.findMany({ where: { familyId, isActive: true }, orderBy: { dueDay: 'asc' } });
    return bills.map((b) => ({ ...b, daysUntilDue: this.daysUntilDue(b.dueDay) }));
  }

  async create(dto: CreateBillDto, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    this.logger.log(`Creating bill "${dto.name}" for family ${familyId}`);
    return this.prisma.bill.create({ data: { ...dto, familyId } });
  }

  async markPaid(id: string, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    const bill = await this.prisma.bill.findUnique({ where: { id } });
    if (!bill || bill.familyId !== familyId) throw new NotFoundException('Bill not found');
    this.logger.log(`Marking bill ${id} as paid`);

    // Update bill immediately
    await this.prisma.bill.update({ where: { id }, data: { lastPaidDate: new Date() } });

    // Queue payment processing if amount is set
    if (bill.amountEstimate) {
      const payoutJob = await this.queueService.queueBillPayment(
        id,
        bill.amountEstimate.toString(),
        familyId,
      );
      return { message: 'Bill marked paid, payment queued', jobId: payoutJob.id };
    }

    return { message: 'Bill marked paid', jobId: null };
  }

  async getJobStatus(jobId: string, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    const job = await this.queueService.getJobStatus(jobId);
    if (!job || job.familyId !== familyId) throw new NotFoundException('Job not found');
    return job;
  }

  async remove(id: string, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    const bill = await this.prisma.bill.findUnique({ where: { id } });
    if (!bill || bill.familyId !== familyId) throw new NotFoundException('Bill not found');
    this.logger.log(`Deleting bill ${id}`);
    return this.prisma.bill.delete({ where: { id } });
  }

  daysUntilDue(dueDay: number): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const year = today.getFullYear();
    const month = today.getMonth();
    const thisMonthDue = new Date(year, month, dueDay);
    if (thisMonthDue >= today) {
      return Math.ceil((thisMonthDue.getTime() - today.getTime()) / 86400000);
    }
    const nextMonthDue = new Date(year, month + 1, dueDay);
    return Math.ceil((nextMonthDue.getTime() - today.getTime()) / 86400000);
  }
}
