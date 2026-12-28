import { Module } from '@nestjs/common';
import { ProvidersModule } from '../providers/providers.module.js';
import { IngestionController, InternalIngestionController } from './ingestion.controller.js';
import { IngestionService } from './ingestion.service.js';

@Module({
  imports: [ProvidersModule],
  controllers: [IngestionController, InternalIngestionController],
  providers: [IngestionService],
})
export class IngestionModule {}
