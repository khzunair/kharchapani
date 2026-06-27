import { IsDecimal, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TransferDto {
  @ApiProperty({ example: 'fam123', description: 'Target family ID' })
  @IsString()
  @IsNotEmpty()
  toFamilyId!: string;

  @ApiProperty({ example: '500.00', description: 'Amount to transfer' })
  @IsDecimal({ decimal_digits: '1,2' })
  @IsNotEmpty()
  amount!: string;

  @ApiProperty({
    example: 'transfer-123456',
    description: 'Idempotency key for duplicate prevention',
  })
  @IsString()
  @IsNotEmpty()
  idempotencyKey!: string;
}
