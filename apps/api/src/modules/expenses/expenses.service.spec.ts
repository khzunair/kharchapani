import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/prisma.service';
import { ExpensesService } from './expenses.service';

const mockPrisma = {
  expense: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  $transaction: jest.fn(),
};

const FAMILY_ID = 'f1';
const USER_ID = 'u1';

describe('ExpensesService', () => {
  let service: ExpensesService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ExpensesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(ExpensesService);
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) => Promise.all(ops));
  });

  describe('create', () => {
    it('creates an expense linked to user and family', async () => {
      const expense = { id: 'e1', amount: 1500, description: 'Groceries', userId: USER_ID, familyId: FAMILY_ID };
      mockPrisma.expense.create.mockResolvedValue(expense);

      const result = await service.create({ amount: 1500, description: 'Groceries' }, USER_ID, FAMILY_ID);
      expect(result.familyId).toBe(FAMILY_ID);
      expect(result.userId).toBe(USER_ID);
    });

    it('throws BadRequestException when user has no family', async () => {
      await expect(service.create({ amount: 100, description: 'Test' }, USER_ID, null)).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('list', () => {
    it('returns paginated expenses', async () => {
      mockPrisma.$transaction.mockResolvedValue([[{ id: 'e1' }], 1]);
      const result = await service.list({ page: 1, limit: 20 }, FAMILY_ID);
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
    });

    it('throws BadRequestException when user has no family', async () => {
      await expect(service.list({}, null)).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('returns the expense', async () => {
      mockPrisma.expense.findUnique.mockResolvedValue({ id: 'e1', familyId: FAMILY_ID });
      const result = await service.findOne('e1', FAMILY_ID);
      expect(result.id).toBe('e1');
    });

    it('throws NotFoundException if expense belongs to different family', async () => {
      mockPrisma.expense.findUnique.mockResolvedValue({ id: 'e1', familyId: 'other' });
      await expect(service.findOne('e1', FAMILY_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates expense when caller is owner', async () => {
      const expense = { id: 'e1', familyId: FAMILY_ID, userId: USER_ID };
      mockPrisma.expense.findUnique.mockResolvedValue(expense);
      mockPrisma.expense.update.mockResolvedValue({ ...expense, amount: 2000 });

      const result = await service.update('e1', { amount: 2000 }, USER_ID, FAMILY_ID);
      expect(result.amount).toBe(2000);
    });

    it('throws ForbiddenException when caller is not owner', async () => {
      mockPrisma.expense.findUnique.mockResolvedValue({ id: 'e1', familyId: FAMILY_ID, userId: 'other-user' });
      await expect(service.update('e1', { amount: 2000 }, USER_ID, FAMILY_ID)).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('remove', () => {
    it('deletes expense when caller is owner', async () => {
      mockPrisma.expense.findUnique.mockResolvedValue({ id: 'e1', familyId: FAMILY_ID, userId: USER_ID });
      mockPrisma.expense.delete.mockResolvedValue({ id: 'e1' });

      await service.remove('e1', USER_ID, FAMILY_ID);
      expect(mockPrisma.expense.delete).toHaveBeenCalledWith({ where: { id: 'e1' } });
    });

    it('throws ForbiddenException when caller is not owner', async () => {
      mockPrisma.expense.findUnique.mockResolvedValue({ id: 'e1', familyId: FAMILY_ID, userId: 'other' });
      await expect(service.remove('e1', USER_ID, FAMILY_ID)).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});
