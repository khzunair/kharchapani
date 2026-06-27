import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getSummary(familyId: string | null) {
    if (!familyId) throw new BadRequestException('You must join or create a family first');
    this.logger.log(`Dashboard summary for family ${familyId}`);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const [expenses, budgets, bills] = await Promise.all([
      this.prisma.expense.findMany({
        where: { familyId, date: { gte: startOfMonth, lte: endOfMonth } },
        include: { category: true },
        orderBy: { amount: 'desc' },
      }),
      this.prisma.budgetGoal.findMany({
        where: { familyId, year: now.getFullYear(), month: now.getMonth() + 1 },
        include: { category: true },
      }),
      this.prisma.bill.findMany({ where: { familyId, isActive: true } }),
    ]);

    const totalSpentThisMonth = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

    const categoryMap = new Map<string, { category: unknown; amount: number }>();
    for (const e of expenses) {
      const key = e.categoryId ?? '__none__';
      const entry = categoryMap.get(key);
      if (entry) entry.amount += Number(e.amount);
      else categoryMap.set(key, { category: e.category, amount: Number(e.amount) });
    }
    const categoryBreakdown = Array.from(categoryMap.values()).map((c) => ({
      category: c.category,
      amount: c.amount,
      percentage: totalSpentThisMonth > 0
        ? Number(((c.amount / totalSpentThisMonth) * 100).toFixed(1))
        : 0,
    }));

    const spendingMap = new Map(
      Array.from(categoryMap.entries()).map(([k, v]) => [k, v.amount]),
    );

    const budgetStatus = budgets.map((b) => {
      const spent = spendingMap.get(b.categoryId) ?? 0;
      return {
        category: b.category,
        limit: Number(b.monthlyLimit),
        spent,
        remaining: Number(b.monthlyLimit) - spent,
      };
    });

    const upcomingBills = bills
      .map((b) => ({ ...b, daysUntilDue: this.daysUntilDue(b.dueDay) }))
      .filter((b) => b.daysUntilDue <= 7)
      .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

    return {
      totalSpentThisMonth,
      categoryBreakdown,
      topExpenses: expenses.slice(0, 5),
      budgetStatus,
      upcomingBills,
    };
  }

  private daysUntilDue(dueDay: number): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const year = today.getFullYear();
    const month = today.getMonth();
    const thisMonthDue = new Date(year, month, dueDay);
    if (thisMonthDue >= today) {
      return Math.ceil((thisMonthDue.getTime() - today.getTime()) / 86400000);
    }
    return Math.ceil((new Date(year, month + 1, dueDay).getTime() - today.getTime()) / 86400000);
  }
}
