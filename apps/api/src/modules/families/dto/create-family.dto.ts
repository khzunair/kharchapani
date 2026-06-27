import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateFamilyDto {
  @ApiProperty({ example: 'Hassan Family' })
  @IsString()
  @MinLength(2)
  name!: string;
}
