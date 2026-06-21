import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../database/prisma.service';
import { AuthService } from './auth.service';

const mockPrisma = { user: { findUnique: jest.fn(), create: jest.fn() } };
const mockJwt = { sign: jest.fn().mockReturnValue('test-token') };

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
      ],
    }).compile();

    service = module.get(AuthService);
    jest.clearAllMocks();
    mockJwt.sign.mockReturnValue('test-token');
  });

  describe('register', () => {
    it('creates user and returns token', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: '1', email: 'a@b.com', name: 'Ali', role: 'MEMBER', familyId: null,
      });

      const result = await service.register({ email: 'a@b.com', name: 'Ali', password: 'password123' });

      expect(result.token).toBe('test-token');
      expect(result.user.email).toBe('a@b.com');
      expect(mockPrisma.user.create).toHaveBeenCalledTimes(1);
    });

    it('throws ConflictException if email exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: '1' });

      await expect(
        service.register({ email: 'a@b.com', name: 'Ali', password: 'password123' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('login', () => {
    it('returns token for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '1', email: 'a@b.com', name: 'Ali', role: 'MEMBER', familyId: null, passwordHash,
      });

      const result = await service.login({ email: 'a@b.com', password: 'password123' });

      expect(result.token).toBe('test-token');
    });

    it('throws UnauthorizedException for unknown email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'a@b.com', password: 'password123' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      const passwordHash = await bcrypt.hash('correct', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '1', email: 'a@b.com', name: 'Ali', role: 'MEMBER', familyId: null, passwordHash,
      });

      await expect(
        service.login({ email: 'a@b.com', password: 'wrong' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
