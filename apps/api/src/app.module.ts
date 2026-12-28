import path from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiModule } from './ai/ai.module.js';
import { AnalysisModule } from './analysis/analysis.module.js';
import { AnalyticsRunnerModule } from './common/services/analytics-runner.module.js';
import { validateEnv } from './config/env.js';
import { PrismaModule } from './database/prisma.module.js';
import { EntitiesModule } from './entities/entities.module.js';
import { IngestionModule } from './ingestion/ingestion.module.js';
import { ProvidersModule } from './providers/providers.module.js';
import { SystemModule } from './system/system.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
      envFilePath: [path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '../../.env')],
    }),
    PrismaModule,
    AnalyticsRunnerModule,
    ProvidersModule,
    IngestionModule,
    EntitiesModule,
    AnalysisModule,
    AiModule,
    SystemModule,
  ],
})
export class AppModule {}
