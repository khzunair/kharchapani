import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateBudgetDto } from './dto/create-budget.dto';

@Injectable()
export class BudgetsService {
  private readonly logger = new Logger(BudgetsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getMonthBudgets(year: number, month: number, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    this.logger.log(`Getting budgets for ${year}-${month}, family ${familyId}`);

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const [budgets, spending] = await Promise.all([
      this.prisma.budgetGoal.findMany({
        where: { familyId, year, month },
        include: { category: true },
      }),
      this.prisma.expense.groupBy({
        by: ['categoryId'],
        where: { familyId, date: { gte: startDate, lte: endDate } },
        _sum: { amount: true },
      }),
    ]);

    const spendingMap = new Map(
      spending.map((s) => [s.categoryId, Number(s._sum.amount ?? 0)]),
    );

    return budgets.map((b) => {
      const actualSpent = spendingMap.get(b.categoryId) ?? 0;
      const monthlyLimit = Number(b.monthlyLimit);
      return {
        category: b.category,
        monthlyLimit,
        actualSpent,
        remaining: monthlyLimit - actualSpent,
        percentUsed: monthlyLimit > 0 ? Number(((actualSpent / monthlyLimit) * 100).toFixed(1)) : 0,
      };
    });
  }

  async createOrUpdate(dto: CreateBudgetDto, familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    this.logger.log(`Upserting budget for category ${dto.categoryId}, ${dto.year}-${dto.month}`);

    return this.prisma.budgetGoal.upsert({
      where: {
        familyId_categoryId_month_year: {
          familyId,
          categoryId: dto.categoryId,
          month: dto.month,
          year: dto.year,
        },
      },
      create: { ...dto, familyId },
      update: { monthlyLimit: dto.monthlyLimit },
      include: { category: true },
    });
  }
}
