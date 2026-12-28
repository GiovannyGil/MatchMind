import { Module } from '@nestjs/common';
import {
  AnalysisController,
  EvaluationsController,
  InternalAnalysisController,
  ModelVersionsController,
  PredictionsController,
} from './analysis.controller.js';
import { AnalysisService } from './analysis.service.js';

@Module({
  controllers: [
    AnalysisController,
    PredictionsController,
    ModelVersionsController,
    EvaluationsController,
    InternalAnalysisController,
  ],
  providers: [AnalysisService],
  exports: [AnalysisService],
})
export class AnalysisModule {}
