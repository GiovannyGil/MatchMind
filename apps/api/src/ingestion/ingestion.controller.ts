import {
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
  CreateIngestionRunRequest,
  CreateIngestionRunResponse,
  IngestionRunDetail,
  IngestionRunSummary,
  PaginatedResponse,
} from '@matchmind/shared-types';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { InternalTokenGuard } from '../common/guards/internal-token.guard.js';
import { CreateIngestionRunDto } from './dto/ingestion.dto.js';
import { IngestionService } from './ingestion.service.js';

export class ListIngestionRunsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  provider?: string;

  @IsOptional()
  @IsIn(['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'pending', 'running', 'completed', 'failed'])
  status?: string;
}

@ApiTags('ingestion')
@Controller('ingestion')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Get('runs')
  @ApiOperation({ summary: 'Historial paginado de importaciones' })
  listRuns(@Query() query: ListIngestionRunsQueryDto): Promise<PaginatedResponse<IngestionRunSummary>> {
    return this.ingestionService.listRuns(query);
  }

  @Get('runs/:id')
  @ApiOperation({ summary: 'Detalle de una importación con contadores y errores' })
  getRun(@Param('id') id: string): Promise<IngestionRunDetail> {
    return this.ingestionService.getRun(id);
  }

  @Post('runs')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Solicita una importación en segundo plano y devuelve el identificador de ejecución',
  })
  createRun(@Body() body: CreateIngestionRunDto): Promise<CreateIngestionRunResponse> {
    const request: CreateIngestionRunRequest = {
      provider: body.provider,
      competitions: body.competitions,
      seasons: body.seasons,
      dryRun: body.dryRun,
    };
    return this.ingestionService.createRun(request);
  }
}

@ApiTags('internal')
@Controller('internal/ingestion')
@UseGuards(InternalTokenGuard)
export class InternalIngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post('runs/:id/dry-run')
  @HttpCode(HttpStatus.OK)
  markDryRunDone(@Param('id') id: string, @Body() body: unknown): Promise<IngestionRunDetail> {
    return this.ingestionService.markDryRunDone(id, body);
  }

  @Post('runs/:id/fail')
  @HttpCode(HttpStatus.OK)
  failRun(
    @Param('id') id: string,
    @Body() body: { code?: unknown; message?: unknown; retryable?: unknown },
  ): Promise<IngestionRunDetail> {
    return this.ingestionService.failRun(id, body ?? {});
  }

  @Post('imports')
  @HttpCode(HttpStatus.OK)
  importPayload(@Body() body: unknown) {
    return this.ingestionService.importPayload(body);
  }
}
