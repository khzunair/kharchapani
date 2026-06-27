import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Utilities' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'یوٹیلیٹیز' })
  @IsString()
  @MinLength(2)
  nameUrdu!: string;

  @ApiProperty({ example: '💡' })
  @IsString()
  icon!: string;

  @ApiProperty({ example: '#4CAF50' })
  @IsString()
  color!: string;
}
