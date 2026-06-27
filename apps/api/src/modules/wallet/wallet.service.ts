import { Injectable, Logger, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CacheService } from '../cache/cache.service';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);
  private readonly WALLET_BALANCE_TTL = 30;
  private readonly DASHBOARD_SUMMARY_TTL = 300;

  constructor(
    private prisma: PrismaService,
    private cache: CacheService,
  ) {}

  async createWallet(familyId: string) {
    return await this.prisma.wallet.create({
      data: {
        familyId,
        balance: 0 as any,
      },
    });
  }

  async getBalance(familyId: string): Promise<any> {
    const cacheKey = `wallet:balance:${familyId}`;
    const cached = await this.cache.get<string>(cacheKey);
    if (cached) {
      return cached;
    }

    const wallet = await this.prisma.wallet.findUnique({
      where: { familyId },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    await this.cache.set(cacheKey, wallet.balance.toString(), this.WALLET_BALANCE_TTL);
    return wallet.balance;
  }

  async topUp(familyId: string, amount: any, idempotencyKey: string): Promise<any> {
    if (amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    const existingTx = await this.prisma.transaction.findUnique({
      where: { idempotencyKey },
    });

    if (existingTx) {
      this.logger.warn(`Duplicate idempotency key: ${idempotencyKey}`);
      throw new ConflictException('Transaction with this idempotency key already exists');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({
        where: { familyId },
      });

      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }

      const newBalance = wallet.balance.plus(amount);

      await tx.wallet.update({
        where: { familyId },
        data: { balance: newBalance },
      });

      await tx.transaction.create({
        data: {
          type: 'TOP_UP' as const,
          amount,
          description: 'Top up wallet',
          idempotencyKey,
          status: 'COMPLETED' as const,
          familyId,
          toWalletId: wallet.id,
        },
      });

      return newBalance;
    });

    await this.invalidateBalanceCache(familyId);
    this.logger.log(`Top up completed: familyId=${familyId}, amount=${amount}`);

    return result;
  }

  async deductExpense(
    familyId: string,
    amount: any,
    expenseId: string,
    idempotencyKey: string,
  ): Promise<any> {
    if (amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    const existingTx = await this.prisma.transaction.findUnique({
      where: { idempotencyKey },
    });

    if (existingTx) {
      throw new ConflictException('Transaction with this idempotency key already exists');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({
        where: { familyId },
      });

      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }

      if (wallet.balance.lessThan(amount)) {
        throw new BadRequestException('Insufficient wallet balance');
      }

      const newBalance = wallet.balance.minus(amount);

      await tx.wallet.update({
        where: { familyId },
        data: { balance: newBalance },
      });

      await tx.transaction.create({
        data: {
          type: 'EXPENSE_DEDUCTION' as const,
          amount,
          description: `Expense deduction for expense ${expenseId}`,
          idempotencyKey,
          status: 'COMPLETED' as const,
          familyId,
          fromWalletId: wallet.id,
          metadata: { expenseId },
        },
      });

      return newBalance;
    });

    await this.invalidateBalanceCache(familyId);
    this.logger.log(`Expense deducted: familyId=${familyId}, expenseId=${expenseId}, amount=${amount}`);

    return result;
  }

  async transfer(
    fromFamilyId: string,
    toFamilyId: string,
    amount: any,
    idempotencyKey: string,
  ): Promise<{ fromBalance: any; toBalance: any }> {
    if (amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    if (fromFamilyId === toFamilyId) {
      throw new BadRequestException('Cannot transfer to the same wallet');
    }

    const existingTx = await this.prisma.transaction.findUnique({
      where: { idempotencyKey },
    });

    if (existingTx) {
      throw new ConflictException('Transaction with this idempotency key already exists');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const fromWallet = await tx.wallet.findUnique({
        where: { familyId: fromFamilyId },
      });

      const toWallet = await tx.wallet.findUnique({
        where: { familyId: toFamilyId },
      });

      if (!fromWallet || !toWallet) {
        throw new NotFoundException('One or both wallets not found');
      }

      if (fromWallet.balance.lessThan(amount)) {
        throw new BadRequestException('Insufficient balance for transfer');
      }

      const fromNewBalance = fromWallet.balance.minus(amount);
      const toNewBalance = toWallet.balance.plus(amount);

      await tx.wallet.update({
        where: { id: fromWallet.id },
        data: { balance: fromNewBalance },
      });

      await tx.wallet.update({
        where: { id: toWallet.id },
        data: { balance: toNewBalance },
      });

      // Double-entry bookkeeping: record both debit and credit
      await tx.transaction.create({
        data: {
          type: 'TRANSFER' as const,
          amount,
          description: `Transfer to family ${toFamilyId}`,
          idempotencyKey: `${idempotencyKey}:from`,
          status: 'COMPLETED' as const,
          familyId: fromFamilyId,
          fromWalletId: fromWallet.id,
          toWalletId: toWallet.id,
        },
      });

      await tx.transaction.create({
        data: {
          type: 'TRANSFER' as const,
          amount,
          description: `Transfer from family ${fromFamilyId}`,
          idempotencyKey: `${idempotencyKey}:to`,
          status: 'COMPLETED' as const,
          familyId: toFamilyId,
          fromWalletId: fromWallet.id,
          toWalletId: toWallet.id,
        },
      });

      return { fromBalance: fromNewBalance, toBalance: toNewBalance };
    });

    await this.invalidateBalanceCache(fromFamilyId);
    await this.invalidateBalanceCache(toFamilyId);
    this.logger.log(
      `Transfer completed: from=${fromFamilyId}, to=${toFamilyId}, amount=${amount}`,
    );

    return result;
  }

  async getTransactions(familyId: string, page: number, limit: number, type?: string, startDate?: Date, endDate?: Date) {
    const skip = (page - 1) * limit;

    const where: any = { familyId };
    if (type) where.type = type;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data: transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  private async invalidateBalanceCache(familyId: string): Promise<void> {
    await this.cache.del(`wallet:balance:${familyId}`);
    await this.cache.del(`dashboard:summary:${familyId}`);
  }
}
