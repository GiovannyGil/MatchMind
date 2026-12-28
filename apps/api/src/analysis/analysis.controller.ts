import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import type {
  AnalysisJobDetail,
  AnalysisJobSummary,
  EvaluationRunItem,
  ModelVersionItem,
  PaginatedResponse,
  PredictionDetail,
  PredictionSummary,
} from '@matchmind/shared-types';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { InternalTokenGuard } from '../common/guards/internal-token.guard.js';
import { AnalysisService } from './analysis.service.js';
import { CreateAnalysisJobDto } from './dto/analysis.dto.js';

const JOB_STATUSES = [
  'PENDING',
  'RUNNING',
  'RETRY_WAIT',
  'SUCCEEDED',
  'FAILED',
  'CANCELLED',
  'pending',
  'running',
  'retry_wait',
  'succeeded',
  'failed',
  'cancelled',
];

export class ListAnalysisJobsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  fixtureId?: string;

  @IsOptional()
  @IsIn(JOB_STATUSES)
  status?: string;
}

export class ListPredictionsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  fixtureId?: string;
}

@ApiTags('analysis')
@Controller('analysis-jobs')
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Solicita un análisis estadístico en segundo plano' })
  create(@Body() body: CreateAnalysisJobDto): Promise<AnalysisJobDetail> {
    return this.analysisService.createJob(body);
  }

  @Get()
  @ApiOperation({ summary: 'Historial de trabajos de análisis' })
  list(
    @Query() query: ListAnalysisJobsQueryDto,
  ): Promise<PaginatedResponse<AnalysisJobSummary>> {
    return this.analysisService.listJobs(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un trabajo, resultado estadístico y explicaciones' })
  get(@Param('id') id: string): Promise<AnalysisJobDetail> {
    return this.analysisService.getJob(id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancela un trabajo pendiente o en ejecución' })
  cancel(@Param('id') id: string): Promise<AnalysisJobDetail> {
    return this.analysisService.cancelJob(id);
  }
}

@ApiTags('predictions')
@Controller('predictions')
export class PredictionsController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Get()
  @ApiOperation({ summary: 'Predicciones persistidas' })
  list(
    @Query() query: ListPredictionsQueryDto,
  ): Promise<PaginatedResponse<PredictionSummary>> {
    return this.analysisService.listPredictions(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de predicción con resultado, modelo y explicaciones' })
  get(@Param('id') id: string): Promise<PredictionDetail> {
    return this.analysisService.getPrediction(id);
  }
}

@ApiTags('models')
@Controller('model-versions')
export class ModelVersionsController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Get()
  @ApiOperation({ summary: 'Versiones de modelo registradas' })
  list(): Promise<{ items: ModelVersionItem[] }> {
    return this.analysisService.listModelVersions();
  }
}

@ApiTags('evaluations')
@Controller('evaluations')
export class EvaluationsController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Get()
  @ApiOperation({ summary: 'Evaluaciones walk-forward guardadas' })
  list(@Query() query: PaginationQueryDto): Promise<PaginatedResponse<EvaluationRunItem>> {
    return this.analysisService.listEvaluations(query);
  }
}

@ApiTags('internal')
@Controller('internal')
@UseGuards(InternalTokenGuard)
export class InternalAnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Post('analysis-jobs/claim')
  @HttpCode(HttpStatus.OK)
  claim(@Body() body: { jobId?: unknown }): Promise<Record<string, unknown>> {
    return this.analysisService.claimJob(body ?? {});
  }

  @Post('analysis-jobs/:id/heartbeat')
  @HttpCode(HttpStatus.OK)
  heartbeat(@Param('id') id: string): Promise<{ ok: true }> {
    return this.analysisService.heartbeatJob(id);
  }

  @Post('analysis-jobs/:id/complete')
  @HttpCode(HttpStatus.OK)
  complete(@Param('id') id: string, @Body() body: { result?: unknown }) {
    return this.analysisService.completeJob(id, body ?? {});
  }

  @Post('analysis-jobs/:id/fail')
  @HttpCode(HttpStatus.OK)
  fail(
    @Param('id') id: string,
    @Body() body: { code?: unknown; message?: unknown; retryable?: unknown },
  ) {
    return this.analysisService.failJob(id, body ?? {});
  }

  @Post('evaluations')
  @HttpCode(HttpStatus.CREATED)
  uploadEvaluation(@Body() body: unknown): Promise<EvaluationRunItem> {
    if (typeof body !== 'object' || body === null) {
      throw new BadRequestException({
        code: 'INVALID_EVALUATION',
        message: 'El cuerpo debe ser un objeto JSON.',
      });
    }
    return this.analysisService.uploadEvaluation(body);
  }
}
