import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../database/prisma.service';
import { AuthService, JwtPayload } from './auth.service';

const mockPrisma = { user: { findUnique: jest.fn(), create: jest.fn() } };
const mockJwt = { sign: jest.fn() };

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
    mockJwt.sign.mockReturnValue('signed-token');
  });

  describe('register', () => {
    it('should register a new user with hashed password', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: '1', email: 'ali@test.com', name: 'Ali', role: 'MEMBER', familyId: null, createdAt: new Date(),
      });

      const result = await service.register({ email: 'ali@test.com', name: 'Ali', password: 'password123' });

      expect(result.email).toBe('ali@test.com');
      expect(result).not.toHaveProperty('passwordHash');
      // Verify bcrypt was called — the create call should contain a hash, not plaintext
      const createData = mockPrisma.user.create.mock.calls[0][0].data;
      expect(createData.passwordHash).toBeDefined();
      expect(createData.passwordHash).not.toBe('password123');
    });

    it('should throw ConflictException on duplicate email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.register({ email: 'ali@test.com', name: 'Ali', password: 'password123' }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should login with correct credentials and return JWT', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '1', email: 'ali@test.com', name: 'Ali', role: 'MEMBER', familyId: null, passwordHash,
      });

      const result = await service.login({ email: 'ali@test.com', password: 'password123' });

      expect(result.access_token).toBe('signed-token');
      expect(mockJwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ sub: '1', email: 'ali@test.com', role: 'MEMBER' }),
      );
    });

    it('should throw UnauthorizedException on non-existent email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'unknown@test.com', password: 'password123' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should throw UnauthorizedException on wrong password', async () => {
      const passwordHash = await bcrypt.hash('correct', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '1', email: 'ali@test.com', name: 'Ali', role: 'MEMBER', familyId: null, passwordHash,
      });

      await expect(
        service.login({ email: 'ali@test.com', password: 'wrong' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('validateUser', () => {
    it('returns user for a valid payload', async () => {
      const user = { id: '1', email: 'ali@test.com', name: 'Ali', role: 'MEMBER', familyId: null };
      mockPrisma.user.findUnique.mockResolvedValue(user);

      const payload: JwtPayload = { sub: '1', email: 'ali@test.com', role: 'MEMBER', familyId: null };
      const result = await service.validateUser(payload);

      expect(result).toEqual(user);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: '1' } }),
      );
    });

    it('returns null for an unknown user id', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const payload: JwtPayload = { sub: 'ghost', email: 'x@x.com', role: 'MEMBER', familyId: null };
      const result = await service.validateUser(payload);

      expect(result).toBeNull();
    });
  });
});
