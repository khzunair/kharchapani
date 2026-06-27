import { Test, TestingModule } from '@nestjs/testing';
import { WalletService } from './wallet.service';
import { CacheService } from '../cache/cache.service';
import { PrismaService } from '../../database/prisma.service';

describe('WalletService', () => {
  let service: WalletService;
  let mockPrisma: any;
  let mockCache: any;

  beforeEach(async () => {
    mockPrisma = {
      wallet: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      transaction: {
        findUnique: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      $transaction: jest.fn((fn) => fn(mockPrisma)),
    };

    mockCache = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      flush: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WalletService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
      ],
    }).compile();

    service = module.get<WalletService>(WalletService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
