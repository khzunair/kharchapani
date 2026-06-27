import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/prisma.service';
import { FamiliesService } from './families.service';

const mockPrisma = {
  family: { create: jest.fn(), findUnique: jest.fn() },
  user: { update: jest.fn(), findUnique: jest.fn() },
  $transaction: jest.fn(),
};

const adminUser = { id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'ADMIN', familyId: 'f1' };
const noFamilyUser = { id: 'u2', email: 'sara@test.com', name: 'Sara', role: 'MEMBER', familyId: null };

describe('FamiliesService', () => {
  let service: FamiliesService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        FamiliesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get(FamiliesService);
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => unknown) => fn(mockPrisma));
  });

  describe('create', () => {
    it('creates a family and promotes user to ADMIN', async () => {
      const family = { id: 'f1', name: 'Hassan Family', createdAt: new Date() };
      mockPrisma.family.create.mockResolvedValue(family);
      mockPrisma.user.update.mockResolvedValue({ id: 'u2', familyId: 'f1', role: 'ADMIN' });

      const result = await service.create({ name: 'Hassan Family' }, noFamilyUser);
      expect(result.id).toBe('f1');
      expect(mockPrisma.family.create).toHaveBeenCalledWith({ data: { name: 'Hassan Family' } });
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'u2' },
        data: { familyId: 'f1', role: 'ADMIN' },
      });
    });

    it('throws ConflictException if user already in a family', async () => {
      await expect(service.create({ name: 'New Family' }, adminUser)).rejects.toBeInstanceOf(ConflictException);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('getMyFamily', () => {
    it('returns family with members', async () => {
      const family = { id: 'f1', name: 'Hassan Family', users: [{ id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'ADMIN', createdAt: new Date() }] };
      mockPrisma.family.findUnique.mockResolvedValue(family);

      const result = await service.getMyFamily('f1');
      expect(result.id).toBe('f1');
      expect(result.users).toHaveLength(1);
    });

    it('throws NotFoundException if user has no family', async () => {
      await expect(service.getMyFamily(null)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws NotFoundException if family record missing', async () => {
      mockPrisma.family.findUnique.mockResolvedValue(null);
      await expect(service.getMyFamily('ghost')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('inviteMember', () => {
    it('adds an existing user to the family', async () => {
      const invitee = { id: 'u3', email: 'sara@test.com', name: 'Sara', familyId: null };
      const updated = { id: 'u3', email: 'sara@test.com', name: 'Sara', role: 'MEMBER', familyId: 'f1' };
      mockPrisma.user.findUnique.mockResolvedValue(invitee);
      mockPrisma.user.update.mockResolvedValue(updated);

      const result = await service.inviteMember({ email: 'sara@test.com' }, adminUser);
      expect(result.familyId).toBe('f1');
      expect(result.role).toBe('MEMBER');
    });

    it('throws ForbiddenException if caller is not ADMIN', async () => {
      const member = { ...adminUser, role: 'MEMBER' };
      await expect(service.inviteMember({ email: 'x@x.com' }, member)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws BadRequestException if caller has no family', async () => {
      await expect(service.inviteMember({ email: 'x@x.com' }, noFamilyUser)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws NotFoundException if invitee not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(service.inviteMember({ email: 'ghost@test.com' }, adminUser)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws ConflictException if invitee already in a family', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'u3', familyId: 'other-family' });
      await expect(service.inviteMember({ email: 'taken@test.com' }, adminUser)).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
