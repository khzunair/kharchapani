import { IsDecimal, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TopUpDto {
  @ApiProperty({ example: '1000.50', description: 'Amount to top up' })
  @IsDecimal({ decimal_digits: '1,2' })
  @IsNotEmpty()
  amount!: string;

  @ApiProperty({
    example: 'top-up-123456',
    description: 'Idempotency key for duplicate prevention',
  })
  @IsString()
  @IsNotEmpty()
  idempotencyKey!: string;
}
