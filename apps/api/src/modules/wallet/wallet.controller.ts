import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { TopUpDto } from './dto/top-up.dto';
import { TransferDto } from './dto/transfer.dto';
import { WalletResponseDto } from './dto/wallet-response.dto';
import { ListTransactionsDto } from './dto/list-transactions.dto';

@ApiTags('Wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/wallet')
export class WalletController {
  constructor(private walletService: WalletService) {}

  @Get()
  @ApiOperation({ summary: 'Get wallet balance' })
  @ApiResponse({ status: 200, type: WalletResponseDto })
  async getWallet(@CurrentUser() user: any): Promise<WalletResponseDto> {
    const balance = await this.walletService.getBalance(user.familyId);
    return {
      id: user.familyId,
      balance: balance.toString(),
      currency: 'PKR',
      familyId: user.familyId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  @Post('top-up')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Top up wallet' })
  @ApiResponse({ status: 201, type: WalletResponseDto })
  async topUp(@CurrentUser() user: any, @Body() dto: TopUpDto): Promise<WalletResponseDto> {
    const newBalance = await this.walletService.topUp(
      user.familyId,
      dto.amount as any,
      dto.idempotencyKey,
    );

    return {
      id: user.familyId,
      balance: newBalance.toString(),
      currency: 'PKR',
      familyId: user.familyId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  @Post('transfer')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Transfer funds to another family' })
  @ApiResponse({ status: 201 })
  async transfer(@CurrentUser() user: any, @Body() dto: TransferDto) {
    const result = await this.walletService.transfer(
      user.familyId,
      dto.toFamilyId,
      dto.amount as any,
      dto.idempotencyKey,
    );

    return {
      fromBalance: result.fromBalance.toString(),
      toBalance: result.toBalance.toString(),
    };
  }

  @Get('transactions')
  @ApiOperation({ summary: 'List wallet transactions' })
  async listTransactions(@CurrentUser() user: any, @Query() dto: ListTransactionsDto) {
    const startDate = dto.startDate ? new Date(dto.startDate) : undefined;
    const endDate = dto.endDate ? new Date(dto.endDate) : undefined;

    return this.walletService.getTransactions(
      user.familyId,
      dto.page || 1,
      dto.limit || 20,
      dto.type as any,
      startDate,
      endDate,
    );
  }
}
