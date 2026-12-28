import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsOptional, IsString, Length } from 'class-validator';

export class CreateIngestionRunDto {
  @ApiProperty({ example: 'openfootball' })
  @IsString()
  @Length(1, 80)
  provider!: string;

  @ApiPropertyOptional({ type: [String], example: ['en.1'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  competitions?: string[];

  @ApiPropertyOptional({ type: [String], example: ['2025-26', '2026-27'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  seasons?: string[];

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;
}
