import { ApiProperty } from '@nestjs/swagger';
import type { DependencyStatus, HealthResponse, ServiceStatus } from '@matchmind/shared-types';

export class HealthResponseDto implements HealthResponse {
  @ApiProperty({ enum: ['ok', 'degraded'] })
  status!: ServiceStatus;

  @ApiProperty({ example: 'matchmind-api' })
  service!: string;

  @ApiProperty({ example: '0.1.0' })
  version!: string;

  @ApiProperty({ example: '2026-01-01T12:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ enum: ['up', 'down'] })
  database!: DependencyStatus;
}
