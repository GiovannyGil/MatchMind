import { Injectable } from '@nestjs/common';
import type { HealthResponse } from '@matchmind/shared-types';
import { PrismaService } from '../database/prisma.service.js';

const SERVICE_NAME = 'matchmind-api';
const SERVICE_VERSION = '0.1.0';

@Injectable()
export class SystemService {
  constructor(private readonly prisma: PrismaService) {}

  async getHealth(): Promise<HealthResponse> {
    const databaseUp = await this.prisma.ping();
    return {
      status: databaseUp ? 'ok' : 'degraded',
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      timestamp: new Date().toISOString(),
      database: databaseUp ? 'up' : 'down',
    };
  }
}
