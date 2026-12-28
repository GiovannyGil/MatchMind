import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class AnalysisOptionsDto {
  @ApiPropertyOptional({ default: 10, minimum: 2, maximum: 50 })
  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(50)
  windowSize?: number;

  @ApiPropertyOptional({ default: 5000, minimum: 100, maximum: 50000 })
  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(50000)
  simulations?: number;

  @ApiPropertyOptional({ default: 42 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  seed?: number;

  @ApiPropertyOptional({ default: 10, minimum: 5, maximum: 20 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(20)
  maxGoals?: number;

  @ApiPropertyOptional({ default: 5, minimum: 0, maximum: 20 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  priorMatches?: number;

  @ApiPropertyOptional({ default: 0.9, minimum: 0.5, maximum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(1)
  recencyDecay?: number;
}

export class CreateAnalysisJobDto {
  @ApiProperty()
  @IsString()
  fixtureId!: string;

  @ApiPropertyOptional({ description: 'Instante límite de información disponible (ISO 8601, UTC)' })
  @IsOptional()
  @IsISO8601({ strict: true })
  predictionCutoff?: string;

  @ApiPropertyOptional({ type: AnalysisOptionsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AnalysisOptionsDto)
  options?: AnalysisOptionsDto;
}
