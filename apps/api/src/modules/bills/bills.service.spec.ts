import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/prisma.service';
import { BillsService } from './bills.service';

const mockPrisma = {
  bill: { findMany: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn(), findUnique: jest.fn() },
};

const FAMILY_ID = 'f1';

describe('BillsService', () => {
  let service: BillsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        BillsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(BillsService);
    jest.clearAllMocks();
  });

  describe('daysUntilDue', () => {
    it('returns 0 when due today', () => {
      const today = new Date().getDate();
      expect(service.daysUntilDue(today)).toBe(0);
    });

    it('returns positive days for a future due day this month', () => {
      const futureDay = new Date().getDate() + 2;
      if (futureDay <= 28) {
        expect(service.daysUntilDue(futureDay)).toBe(2);
      }
    });
  });

  describe('list', () => {
    it('returns bills with daysUntilDue computed', async () => {
      mockPrisma.bill.findMany.mockResolvedValue([{ id: 'b1', name: 'Electricity', dueDay: 15, familyId: FAMILY_ID }]);
      const result = await service.list(FAMILY_ID);
      expect(result[0]).toHaveProperty('daysUntilDue');
    });

    it('throws BadRequestException when no family', async () => {
      await expect(service.list(null)).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('create', () => {
    it('creates a bill for the family', async () => {
      const bill = { id: 'b1', name: 'Internet', dueDay: 10, familyId: FAMILY_ID };
      mockPrisma.bill.create.mockResolvedValue(bill);

      const result = await service.create({ name: 'Internet', dueDay: 10 }, FAMILY_ID);
      expect(result.familyId).toBe(FAMILY_ID);
    });
  });

  describe('markPaid', () => {
    it('marks bill as paid without amount', async () => {
      mockPrisma.bill.findUnique.mockResolvedValue({ id: 'b1', familyId: FAMILY_ID, amountEstimate: null });
      mockPrisma.bill.update.mockResolvedValue({ id: 'b1', lastPaidDate: new Date() });

      const result = await service.markPaid('b1', FAMILY_ID);
      expect(result.message).toBe('Bill marked paid');
      expect(result.jobId).toBeNull();
    });

    it('throws NotFoundException for wrong family', async () => {
      mockPrisma.bill.findUnique.mockResolvedValue({ id: 'b1', familyId: 'other' });
      await expect(service.markPaid('b1', FAMILY_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
