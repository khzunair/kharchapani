import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ListExpensesDto } from './dto/list-expenses.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpensesService {
  private readonly logger = new Logger(ExpensesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateExpenseDto, userId: string, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    this.logger.log(`Creating expense for user ${userId} in family ${familyId}`);
    return this.prisma.expense.create({
      data: { ...dto, userId, familyId },
      include: { category: true },
    });
  }

  async list(query: ListExpensesDto, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { familyId };
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.startDate || query.endDate) {
      where.date = {
        ...(query.startDate && { gte: query.startDate }),
        ...(query.endDate && { lte: query.endDate }),
      };
    }
    if (query.minAmount != null || query.maxAmount != null) {
      where.amount = {
        ...(query.minAmount != null && { gte: query.minAmount }),
        ...(query.maxAmount != null && { lte: query.maxAmount }),
      };
    }

    const orderBy = { [query.sortBy ?? 'date']: query.sortOrder ?? 'desc' };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.expense.findMany({ where, skip, take: limit, orderBy, include: { category: true } }),
      this.prisma.expense.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    const expense = await this.prisma.expense.findUnique({ where: { id }, include: { category: true } });
    if (!expense || expense.familyId !== familyId) throw new NotFoundException('Expense not found');
    return expense;
  }

  async update(id: string, dto: UpdateExpenseDto, userId: string, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    const expense = await this.prisma.expense.findUnique({ where: { id } });
    if (!expense || expense.familyId !== familyId) throw new NotFoundException('Expense not found');
    if (expense.userId !== userId) throw new ForbiddenException('You can only update your own expenses');
    this.logger.log(`Updating expense ${id}`);
    return this.prisma.expense.update({ where: { id }, data: dto, include: { category: true } });
  }

  async remove(id: string, userId: string, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    const expense = await this.prisma.expense.findUnique({ where: { id } });
    if (!expense || expense.familyId !== familyId) throw new NotFoundException('Expense not found');
    if (expense.userId !== userId) throw new ForbiddenException('You can only delete your own expenses');
    this.logger.log(`Deleting expense ${id}`);
    return this.prisma.expense.delete({ where: { id } });
  }
}
