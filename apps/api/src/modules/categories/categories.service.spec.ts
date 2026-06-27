import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/prisma.service';
import { CategoriesService } from './categories.service';

const mockPrisma = {
  category: { findMany: jest.fn(), create: jest.fn() },
};

describe('CategoriesService', () => {
  let service: CategoriesService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(CategoriesService);
    jest.clearAllMocks();
  });

  describe('list', () => {
    it('returns global + family categories', async () => {
      const cats = [
        { id: 'c1', name: 'Grocery', familyId: null },
        { id: 'c2', name: 'Custom', familyId: 'f1' },
      ];
      mockPrisma.category.findMany.mockResolvedValue(cats);

      const result = await service.list('f1');
      expect(result).toHaveLength(2);
      expect(mockPrisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { OR: [{ familyId: null }, { familyId: 'f1' }] } }),
      );
    });

    it('returns only global categories when familyId is null', async () => {
      mockPrisma.category.findMany.mockResolvedValue([{ id: 'c1', name: 'Grocery', familyId: null }]);
      await service.list(null);
      expect(mockPrisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { OR: [{ familyId: null }, { familyId: undefined }] } }),
      );
    });
  });

  describe('create', () => {
    it('creates a family-specific category', async () => {
      const cat = { id: 'c3', name: 'Utilities', nameUrdu: 'یوٹیلیٹیز', icon: '💡', color: '#4CAF50', familyId: 'f1' };
      mockPrisma.category.create.mockResolvedValue(cat);

      const result = await service.create({ name: 'Utilities', nameUrdu: 'یوٹیلیٹیز', icon: '💡', color: '#4CAF50' }, 'f1');
      expect(result.familyId).toBe('f1');
      expect(mockPrisma.category.create).toHaveBeenCalledWith({ data: expect.objectContaining({ familyId: 'f1' }) });
    });

    it('throws BadRequestException when user has no family', async () => {
      await expect(
        service.create({ name: 'Utilities', nameUrdu: 'یوٹیلیٹیز', icon: '💡', color: '#4CAF50' }, null),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockPrisma.category.create).not.toHaveBeenCalled();
    });
  });
});
