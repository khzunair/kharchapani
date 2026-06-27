import { ApiProperty } from '@nestjs/swagger';

export class WalletResponseDto {
  @ApiProperty({ example: 'wallet-123' })
  id!: string;

  @ApiProperty({ example: '5000.50' })
  balance!: string;

  @ApiProperty({ example: 'PKR' })
  currency!: string;

  @ApiProperty({ example: 'fam123' })
  familyId!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
