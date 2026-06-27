import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/prisma.service';
import { BudgetsService } from './budgets.service';

const mockPrisma = {
  budgetGoal: { findMany: jest.fn(), upsert: jest.fn() },
  expense: { groupBy: jest.fn() },
};

const FAMILY_ID = 'f1';

describe('BudgetsService', () => {
  let service: BudgetsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        BudgetsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(BudgetsService);
    jest.clearAllMocks();
  });

  describe('getMonthBudgets', () => {
    it('returns budgets with actual spending calculated', async () => {
      const category = { id: 'c1', name: 'Grocery' };
      mockPrisma.budgetGoal.findMany.mockResolvedValue([
        { id: 'bg1', categoryId: 'c1', monthlyLimit: 10000, month: 6, year: 2024, category },
      ]);
      mockPrisma.expense.groupBy.mockResolvedValue([
        { categoryId: 'c1', _sum: { amount: 4500 } },
      ]);

      const result = await service.getMonthBudgets(2024, 6, FAMILY_ID);
      expect(result).toHaveLength(1);
      expect(result[0].actualSpent).toBe(4500);
      expect(result[0].remaining).toBe(5500);
      expect(result[0].percentUsed).toBe(45);
    });

    it('returns 0 spending for categories with no expenses', async () => {
      const category = { id: 'c1', name: 'Grocery' };
      mockPrisma.budgetGoal.findMany.mockResolvedValue([
        { id: 'bg1', categoryId: 'c1', monthlyLimit: 10000, month: 6, year: 2024, category },
      ]);
      mockPrisma.expense.groupBy.mockResolvedValue([]);

      const result = await service.getMonthBudgets(2024, 6, FAMILY_ID);
      expect(result[0].actualSpent).toBe(0);
      expect(result[0].remaining).toBe(10000);
    });

    it('throws BadRequestException when no family', async () => {
      await expect(service.getMonthBudgets(2024, 6, null)).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('createOrUpdate', () => {
    it('upserts a budget goal', async () => {
      const goal = { id: 'bg1', categoryId: 'c1', monthlyLimit: 10000, month: 6, year: 2024, familyId: FAMILY_ID };
      mockPrisma.budgetGoal.upsert.mockResolvedValue(goal);

      const result = await service.createOrUpdate(
        { categoryId: 'c1', monthlyLimit: 10000, month: 6, year: 2024 },
        FAMILY_ID,
      );
      expect(result.monthlyLimit).toBe(10000);
      expect(mockPrisma.budgetGoal.upsert).toHaveBeenCalled();
    });
  });
});
