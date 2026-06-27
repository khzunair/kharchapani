import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueService } from './queue.service';
import { BillPaymentProcessor } from './processors/bill-payment.processor';
import { WalletModule } from '../wallet/wallet.module';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
    }),
    BullModule.registerQueue(
      {
        name: 'bill-payments',
      },
      {
        name: 'notifications',
      },
      {
        name: 'reports',
      },
    ),
    WalletModule,
  ],
  providers: [QueueService, BillPaymentProcessor],
  exports: [QueueService],
})
export class QueueModule {}
