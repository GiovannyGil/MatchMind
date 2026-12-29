import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  AiExplanationResponse,
  AiExplanationValidation,
  AnalysisJobDetail,
  AnalysisJobStatus,
  AnalysisJobSummary,
  AnalysisResultPayload,
  AnalysisSource,
  CreateAnalysisJobRequest,
  DataQuality,
  EvaluationRunItem,
  FixtureBrief,
  ModelVersionItem,
  ModelVersionRef,
  PaginatedResponse,
  PredictionDetail,
  PredictionSummary,
  ProbabilityDistribution,
} from '@matchmind/shared-types';
import type { Prisma } from '../generated/prisma/client.js';
import { AnalyticsRunnerService, type CommandResult } from '../common/services/analytics-runner.service.js';
import { paginationMeta, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { PrismaService } from '../database/prisma.service.js';
import { assertValidAnalysisResult } from './result-validator.js';

const MODEL_NAME = 'poisson-baseline';
const MODEL_VERSION = '1';
const STALE_HEARTBEAT_MS = 120_000;
const DEFAULT_WORKER_TIMEOUT_MS = 180_000;

const jobFixtureInclude = {
  competition: { select: { id: true, name: true, country: true, type: true } },
  season: { select: { id: true, label: true, competitionId: true } },
  homeTeam: { select: { id: true, name: true, country: true } },
  awayTeam: { select: { id: true, name: true, country: true } },
} satisfies Prisma.FixtureInclude;

type JobFixture = Prisma.FixtureGetPayload<{ include: typeof jobFixtureInclude }>;

type JobRow = Prisma.AnalysisJobGetPayload<{
  include: { fixture: { include: typeof jobFixtureInclude }; prediction: true };
}>;

type ExplanationRow = Prisma.AiExplanationGetPayload<Record<string, never>>;

export interface ListJobsQuery extends PaginationQueryDto {
  fixtureId?: string;
  status?: string;
}

export interface ListPredictionsQuery extends PaginationQueryDto {
  fixtureId?: string;
}

function mapFixtureBrief(fixture: JobFixture): FixtureBrief {
  return {
    id: fixture.id,
    scheduledAt: fixture.scheduledAt.toISOString(),
    status: fixture.status,
    homeScore: fixture.homeScore,
    awayScore: fixture.awayScore,
    homeTeam: {
      id: fixture.homeTeam.id,
      name: fixture.homeTeam.name,
      country: fixture.homeTeam.country,
    },
    awayTeam: {
      id: fixture.awayTeam.id,
      name: fixture.awayTeam.name,
      country: fixture.awayTeam.country,
    },
    competition: fixture.competition,
    season: {
      id: fixture.season.id,
      label: fixture.season.label,
      competitionId: fixture.season.competitionId,
    },
  };
}

function jsonObject(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function parseResultPayload(value: unknown): AnalysisResultPayload | null {
  const object = jsonObject(value);
  if (!object) return null;
  return object as unknown as AnalysisResultPayload;
}

function parseValidation(value: unknown): AiExplanationValidation {
  const object = jsonObject(value);
  if (!object) {
    return { valid: false, warnings: ['Explicación sin validación registrada.'], checkedNumbers: 0, unmatchedPercentages: [] };
  }
  return {
    valid: object.valid === true,
    warnings: Array.isArray(object.warnings) ? object.warnings.map(String) : [],
    checkedNumbers: typeof object.checkedNumbers === 'number' ? object.checkedNumbers : 0,
    unmatchedPercentages: Array.isArray(object.unmatchedPercentages)
      ? object.unmatchedPercentages.filter((item): item is number => typeof item === 'number')
      : [],
  };
}

function mapExplanation(row: ExplanationRow, sources: AnalysisSource[]): AiExplanationResponse {
  return {
    id: row.id,
    analysisJobId: row.analysisJobId,
    predictionId: row.predictionId,
    model: row.model,
    promptVersion: row.promptVersion,
    content: row.content,
    sources,
    validation: parseValidation(row.validation),
    durationMs: row.durationMs,
    createdAt: row.createdAt.toISOString(),
  };
}

function parseDataQuality(value: unknown): DataQuality | null {
  const object = jsonObject(value);
  if (!object) return null;
  const level = object.level === 'HIGH' || object.level === 'LOW' ? object.level : 'MEDIUM';
  return {
    level,
    missingFields: Array.isArray(object.missingFields) ? object.missingFields.map(String) : [],
    warnings: Array.isArray(object.warnings) ? object.warnings.map(String) : [],
  };
}

function parseProbabilities(value: unknown): ProbabilityDistribution {
  const object = jsonObject(value);
  const homeWin = typeof object?.homeWin === 'number' ? object.homeWin : 0;
  const draw = typeof object?.draw === 'number' ? object.draw : 0;
  const awayWin = typeof object?.awayWin === 'number' ? object.awayWin : 0;
  return { homeWin, draw, awayWin };
}

function toJobSummary(row: JobRow): AnalysisJobSummary {
  return {
    id: row.id,
    jobType: row.jobType,
    status: row.status as AnalysisJobStatus,
    contractVersion: row.contractVersion,
    fixtureId: row.fixtureId,
    predictionCutoff: row.predictionCutoff?.toISOString() ?? null,
    attemptCount: row.attemptCount,
    maxAttempts: row.maxAttempts,
    errorCode: row.errorCode,
    errorMessage: row.errorMessage,
    correlationId: row.correlationId,
    availableAt: row.availableAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    startedAt: row.startedAt?.toISOString() ?? null,
    finishedAt: row.finishedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
    predictionId: row.prediction?.id ?? null,
    fixture: row.fixture ? mapFixtureBrief(row.fixture) : null,
  };
}

function toModelRef(model: {
  id: string;
  name: string;
  version: string;
  description: string | null;
  algorithm: string | null;
  trainedAt: Date | null;
}): ModelVersionRef {
  return {
    id: model.id,
    name: model.name,
    version: model.version,
    label: `${model.name}-${model.version}`,
    description: model.description,
    algorithm: model.algorithm,
    trainedAt: model.trainedAt?.toISOString() ?? null,
  };
}

@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly analyticsRunner: AnalyticsRunnerService,
  ) {}

  async createJob(dto: CreateAnalysisJobRequest): Promise<AnalysisJobDetail> {
    const fixture = await this.prisma.fixture.findUnique({ where: { id: dto.fixtureId } });
    if (!fixture) {
      throw new NotFoundException({
        code: 'FIXTURE_NOT_FOUND',
        message: `No existe el partido ${dto.fixtureId}.`,
      });
    }

    const now = new Date();
    const kickoff = fixture.scheduledAt;
    let cutoff: Date;
    if (dto.predictionCutoff) {
      cutoff = new Date(dto.predictionCutoff);
      if (Number.isNaN(cutoff.getTime())) {
        throw new BadRequestException({
          code: 'INVALID_CUTOFF',
          message: 'predictionCutoff debe ser una fecha ISO 8601 válida.',
        });
      }
      if (cutoff.getTime() > now.getTime()) {
        throw new BadRequestException({
          code: 'INVALID_CUTOFF',
          message: 'predictionCutoff no puede ser posterior al instante actual.',
        });
      }
      if (cutoff.getTime() > kickoff.getTime()) {
        throw new BadRequestException({
          code: 'CUTOFF_AFTER_KICKOFF',
          message:
            'predictionCutoff no puede ser posterior al inicio del partido: se evitaría fuga de información.',
        });
      }
    } else {
      cutoff = kickoff.getTime() < now.getTime() ? kickoff : now;
    }

    const active = await this.prisma.analysisJob.findFirst({
      where: { fixtureId: fixture.id, status: { in: ['PENDING', 'RUNNING', 'RETRY_WAIT'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (active) {
      throw new ConflictException({
        code: 'ANALYSIS_ALREADY_RUNNING',
        message: `Ya existe un análisis en curso para este partido (${active.id}).`,
        details: [{ jobId: active.id }],
      });
    }

    const options = {
      windowSize: dto.options?.windowSize ?? 10,
      simulations: dto.options?.simulations ?? 5000,
      seed: dto.options?.seed ?? 42,
      maxGoals: dto.options?.maxGoals ?? 10,
      priorMatches: dto.options?.priorMatches ?? 5,
      recencyDecay: dto.options?.recencyDecay ?? 0.9,
    };
    for (const [key, value] of Object.entries(options)) {
      if (!Number.isFinite(value)) {
        throw new BadRequestException({
          code: 'INVALID_OPTIONS',
          message: `La opción ${key} debe ser numérica.`,
        });
      }
    }

    const jobId = `job_${randomUUID()}`;
    const requestedAt = now.toISOString();
    const requestPayload = {
      contractVersion: '1.0',
      jobId,
      jobType: 'MATCH_ANALYSIS',
      requestedAt,
      predictionCutoff: cutoff.toISOString(),
      fixtureId: fixture.id,
      options,
    };

    await this.prisma.analysisJob.create({
      data: {
        id: jobId,
        jobType: 'MATCH_ANALYSIS',
        status: 'PENDING',
        contractVersion: '1.0',
        fixtureId: fixture.id,
        predictionCutoff: cutoff,
        options: options as Prisma.InputJsonValue,
        requestPayload: requestPayload as Prisma.InputJsonValue,
        maxAttempts: 3,
      },
    });

    this.analyticsRunner.spawnAnalyticsTask(
      ['-m', 'matchmind.cli', 'worker', '--job-id', jobId],
      {
        timeoutMs: DEFAULT_WORKER_TIMEOUT_MS,
        onExit: (result) => {
          void this.handleWorkerExit(jobId, result).catch((error: unknown) => {
            this.logger.error(
              `No se pudo registrar el fin del trabajo ${jobId}: ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
          });
        },
      },
    );

    return this.getJob(jobId);
  }

  private async handleWorkerExit(jobId: string, result: CommandResult): Promise<void> {
    const job = await this.prisma.analysisJob.findUnique({ where: { id: jobId } });
    if (!job) return;
    if (!['PENDING', 'RUNNING', 'RETRY_WAIT'].includes(job.status)) return;

    const code = result.timedOut ? 'ANALYSIS_TIMEOUT' : 'WORKER_EXITED';
    const detail = `${result.stderr.slice(-300)} ${result.stdout.slice(-400)}`.trim();
    const message = result.timedOut
      ? `El worker excedió el tiempo máximo (${Math.round(DEFAULT_WORKER_TIMEOUT_MS / 1000)} s).`
      : `El worker terminó sin completar el trabajo (código ${String(result.exitCode)}). ${detail}`.trim();
    await this.failJob(jobId, { code, message, retryable: false });
  }

  private async recoverStaleJobs(): Promise<void> {
    const threshold = new Date(Date.now() - STALE_HEARTBEAT_MS);
    const stale = await this.prisma.analysisJob.findMany({
      where: {
        status: 'RUNNING',
        OR: [{ heartbeatAt: { lt: threshold } }, { heartbeatAt: null, startedAt: { lt: threshold } }],
      },
    });
    for (const job of stale) {
      if (job.attemptCount >= job.maxAttempts) {
        await this.prisma.analysisJob.updateMany({
          where: { id: job.id, status: 'RUNNING' },
          data: {
            status: 'FAILED',
            errorCode: 'HEARTBEAT_TIMEOUT',
            errorMessage: 'El trabajo quedó marcado como RUNNING sin señales de vida.',
            finishedAt: new Date(),
          },
        });
      } else {
        await this.prisma.analysisJob.updateMany({
          where: { id: job.id, status: 'RUNNING' },
          data: {
            status: 'RETRY_WAIT',
            availableAt: new Date(),
            errorCode: 'HEARTBEAT_TIMEOUT',
            errorMessage: 'Se recuperó un trabajo interrumpido para reintentarlo.',
          },
        });
      }
    }
  }

  async listJobs(query: ListJobsQuery): Promise<PaginatedResponse<AnalysisJobSummary>> {
    const { page, pageSize, skip, take } = paginationMeta(query);
    const where: Prisma.AnalysisJobWhereInput = {
      ...(query.fixtureId ? { fixtureId: query.fixtureId } : {}),
      ...(query.status ? { status: query.status.toUpperCase() } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.analysisJob.count({ where }),
      this.prisma.analysisJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { fixture: { include: jobFixtureInclude }, prediction: true },
      }),
    ]);
    return { items: rows.map(toJobSummary), total, page, pageSize };
  }

  async getJob(id: string): Promise<AnalysisJobDetail> {
    const row = await this.prisma.analysisJob.findUnique({
      where: { id },
      include: {
        fixture: { include: jobFixtureInclude },
        prediction: true,
        explanations: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!row) {
      throw new NotFoundException({
        code: 'ANALYSIS_JOB_NOT_FOUND',
        message: `No existe el trabajo de análisis ${id}.`,
      });
    }
    const resultPayload = parseResultPayload(row.resultPayload);
    const sources = resultPayload?.sources ?? [];
    return {
      ...toJobSummary(row),
      options: jsonObject(row.options),
      resultPayload,
      explanations: row.explanations.map((explanation) => mapExplanation(explanation, sources)),
    };
  }

  async cancelJob(id: string): Promise<AnalysisJobDetail> {
    const job = await this.prisma.analysisJob.findUnique({ where: { id } });
    if (!job) {
      throw new NotFoundException({
        code: 'ANALYSIS_JOB_NOT_FOUND',
        message: `No existe el trabajo de análisis ${id}.`,
      });
    }
    if (['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(job.status)) {
      throw new ConflictException({
        code: 'JOB_NOT_CANCELLABLE',
        message: `El trabajo ya está en estado ${job.status} y no puede cancelarse.`,
      });
    }
    await this.prisma.analysisJob.update({
      where: { id },
      data: { status: 'CANCELLED', finishedAt: new Date(), errorCode: 'CANCELLED', errorMessage: 'Cancelado por el usuario.' },
    });
    return this.getJob(id);
  }

  /** Reclama atómicamente un trabajo elegible y devuelve el dataset necesario para el worker. */
  async claimJob(body: { jobId?: unknown }): Promise<Record<string, unknown>> {
    await this.recoverStaleJobs();
    const jobId = typeof body.jobId === 'string' && body.jobId.trim() ? body.jobId.trim() : null;
    const now = new Date();

    const candidates = await this.prisma.analysisJob.findMany({
      where: {
        ...(jobId ? { id: jobId } : {}),
        OR: [
          { status: 'PENDING' },
          { status: 'RETRY_WAIT', OR: [{ availableAt: null }, { availableAt: { lte: now } }] },
        ],
      },
      orderBy: { createdAt: 'asc' },
      take: 5,
    });

    for (const candidate of candidates) {
      const claimed = await this.prisma.analysisJob.updateMany({
        where: {
          id: candidate.id,
          OR: [
            { status: 'PENDING' },
            { status: 'RETRY_WAIT', OR: [{ availableAt: null }, { availableAt: { lte: now } }] },
          ],
        },
        data: {
          status: 'RUNNING',
          attemptCount: { increment: 1 },
          startedAt: now,
          heartbeatAt: now,
          finishedAt: null,
          errorCode: null,
          errorMessage: null,
        },
      });
      if (claimed.count !== 1) continue;

      const job = await this.prisma.analysisJob.findUnique({
        where: { id: candidate.id },
        include: { fixture: { include: jobFixtureInclude } },
      });
      if (!job || !job.fixture || !job.predictionCutoff) {
        await this.prisma.analysisJob.update({
          where: { id: candidate.id },
          data: {
            status: 'FAILED',
            errorCode: 'MISSING_FIXTURE',
            errorMessage: 'El trabajo no tiene partido o fecha de corte asociados.',
            finishedAt: new Date(),
          },
        });
        continue;
      }

      const history = await this.prisma.fixture.findMany({
        where: {
          competitionId: job.fixture.competitionId,
          status: 'FINISHED',
          homeScore: { not: null },
          awayScore: { not: null },
          scheduledAt: { lt: job.predictionCutoff },
          id: { not: job.fixture.id },
        },
        orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          seasonId: true,
          scheduledAt: true,
          homeTeamId: true,
          awayTeamId: true,
          homeScore: true,
          awayScore: true,
        },
      });

      const mapping = await this.prisma.providerMapping.findFirst({
        where: { entityType: 'fixture', internalId: job.fixture.id },
        include: { provider: true },
      });
      const metadata = jsonObject(mapping?.metadata);
      const source: AnalysisSource = {
        providerKey: mapping?.provider.key ?? 'local',
        name: mapping?.provider.name ?? 'Datos locales de MatchMind',
        url: job.fixture.sourceUrl,
        license: mapping?.provider.license ?? null,
        retrievedAt: typeof metadata?.observedAt === 'string' ? metadata.observedAt : null,
      };

      return {
        job: {
          id: job.id,
          jobType: job.jobType,
          status: job.status,
          contractVersion: job.contractVersion,
          fixtureId: job.fixtureId,
          predictionCutoff: job.predictionCutoff.toISOString(),
          options: jsonObject(job.options) ?? {},
          requestPayload: job.requestPayload,
          attemptCount: job.attemptCount,
          maxAttempts: job.maxAttempts,
        },
        fixture: {
          id: job.fixture.id,
          competitionId: job.fixture.competitionId,
          seasonId: job.fixture.seasonId,
          homeTeamId: job.fixture.homeTeamId,
          awayTeamId: job.fixture.awayTeamId,
          scheduledAt: job.fixture.scheduledAt.toISOString(),
          status: job.fixture.status,
          homeScore: job.fixture.homeScore,
          awayScore: job.fixture.awayScore,
          competition: job.fixture.competition,
          season: { id: job.fixture.season.id, label: job.fixture.season.label },
          homeTeam: { id: job.fixture.homeTeam.id, name: job.fixture.homeTeam.name },
          awayTeam: { id: job.fixture.awayTeam.id, name: job.fixture.awayTeam.name },
        },
        history: history.map((row) => ({
          id: row.id,
          seasonId: row.seasonId,
          scheduledAt: row.scheduledAt.toISOString(),
          homeTeamId: row.homeTeamId,
          awayTeamId: row.awayTeamId,
          homeScore: row.homeScore ?? 0,
          awayScore: row.awayScore ?? 0,
        })),
        sources: [source],
      };
    }

    return { job: null };
  }

  async heartbeatJob(id: string): Promise<{ ok: true }> {
    const updated = await this.prisma.analysisJob.updateMany({
      where: { id, status: 'RUNNING' },
      data: { heartbeatAt: new Date() },
    });
    if (updated.count === 0) {
      const job = await this.prisma.analysisJob.findUnique({ where: { id } });
      if (!job) {
        throw new NotFoundException({
          code: 'ANALYSIS_JOB_NOT_FOUND',
          message: `No existe el trabajo de análisis ${id}.`,
        });
      }
    }
    return { ok: true };
  }

  async completeJob(
    id: string,
    body: { result?: unknown },
  ): Promise<{ jobId: string; predictionId: string | null; status: AnalysisJobStatus }> {
    const existing = await this.prisma.analysisJob.findUnique({
      where: { id },
      include: { prediction: true },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'ANALYSIS_JOB_NOT_FOUND',
        message: `No existe el trabajo de análisis ${id}.`,
      });
    }
    if (existing.status === 'SUCCEEDED') {
      return {
        jobId: id,
        predictionId: existing.prediction?.id ?? null,
        status: 'SUCCEEDED',
      };
    }
    if (existing.status !== 'RUNNING') {
      throw new ConflictException({
        code: 'JOB_NOT_RUNNING',
        message: `El trabajo está en estado ${existing.status}; no se puede completar.`,
      });
    }
    if (!existing.fixtureId || !existing.predictionCutoff) {
      throw new BadRequestException({
        code: 'JOB_INCOMPLETE',
        message: 'El trabajo no tiene partido o fecha de corte.',
      });
    }

    const result = assertValidAnalysisResult(body.result, id);
    if (!result.metadata || typeof result.metadata !== 'object') {
      throw new BadRequestException({
        code: 'INVALID_ANALYSIS_RESULT',
        message: 'metadata es obligatorio.',
      });
    }

    const label = result.modelVersion;
    const dash = label.lastIndexOf('-');
    const modelName = dash > 0 ? label.slice(0, dash) : MODEL_NAME;
    const modelVersion = dash > 0 ? label.slice(dash + 1) : MODEL_VERSION;

    const predictionId = await this.prisma.$transaction(async (tx) => {
      const model = await tx.modelVersion.upsert({
        where: { name_version: { name: modelName, version: modelVersion } },
        create: {
          name: modelName,
          version: modelVersion,
          description: 'Baseline Poisson con forma reciente ponderada y simulación Monte Carlo.',
          algorithm: 'Poisson + Monte Carlo',
          parameters: {
            modelVersion: label,
            features: result.features,
            metadata: result.metadata,
          } as Prisma.InputJsonValue,
          trainedAt: new Date(),
          datasetRef: 'OpenFootball football.json (CC0-1.0)',
        },
        update: {
          parameters: {
            modelVersion: label,
            features: result.features,
            metadata: result.metadata,
          } as Prisma.InputJsonValue,
          trainedAt: new Date(),
        },
      });

      const sortedScores = [...(result.scoreMatrix?.entries ?? [])]
        .sort((a, b) => b.probability - a.probability)
        .slice(0, 12);
      const prediction = await tx.prediction.create({
        data: {
          fixtureId: existing.fixtureId as string,
          modelVersionId: model.id,
          analysisJobId: existing.id,
          predictionCutoff: existing.predictionCutoff as Date,
          probabilities: {
            homeWin: result.probabilities.homeWin,
            draw: result.probabilities.draw,
            awayWin: result.probabilities.awayWin,
            expectedGoals: result.expectedGoals,
            markets: result.markets,
            topScorelines: sortedScores,
          } as unknown as Prisma.InputJsonValue,
          featureSetVersion: result.metadata.featureSetVersion ?? '1',
          dataQuality: result.dataQuality as unknown as Prisma.InputJsonValue,
          assumptions: {
            features: result.features,
            limitations: result.limitations,
            sources: result.sources,
            modelVersion: label,
          } as unknown as Prisma.InputJsonValue,
        },
      });

      const featureRows: Array<{ name: string; value: number; unit?: string; source: string; version: string }> = [];
      for (const [key, value] of Object.entries(result.features ?? {})) {
        if (typeof value === 'number' && Number.isFinite(value)) {
          featureRows.push({
            name: key,
            value,
            source: 'matchmind-analytics',
            version: String(result.metadata.featureSetVersion ?? '1'),
          });
        }
      }
      if (result.expectedGoals) {
        featureRows.push({
          name: 'expected_goals_home',
          value: result.expectedGoals.home,
          unit: 'goals',
          source: 'poisson-baseline',
          version: modelVersion,
        });
        featureRows.push({
          name: 'expected_goals_away',
          value: result.expectedGoals.away,
          unit: 'goals',
          source: 'poisson-baseline',
          version: modelVersion,
        });
      }
      const seen = new Set<string>();
      for (const feature of featureRows) {
        if (seen.has(feature.name)) continue;
        seen.add(feature.name);
        await tx.predictionFeature.create({
          data: {
            predictionId: prediction.id,
            name: feature.name,
            value: feature.value,
            unit: feature.unit ?? null,
            source: feature.source,
            version: feature.version,
          },
        });
      }

      await tx.analysisJob.update({
        where: { id: existing.id },
        data: {
          status: 'SUCCEEDED',
          resultPayload: result as unknown as Prisma.InputJsonValue,
          finishedAt: new Date(),
          heartbeatAt: new Date(),
          errorCode: null,
          errorMessage: null,
        },
      });
      return prediction.id;
    });

    return { jobId: id, predictionId, status: 'SUCCEEDED' };
  }

  async failJob(
    id: string,
    body: { code?: unknown; message?: unknown; retryable?: unknown },
  ): Promise<{ jobId: string; status: AnalysisJobStatus; retryAfterMs: number | null }> {
    const job = await this.prisma.analysisJob.findUnique({ where: { id } });
    if (!job) {
      throw new NotFoundException({
        code: 'ANALYSIS_JOB_NOT_FOUND',
        message: `No existe el trabajo de análisis ${id}.`,
      });
    }
    if (job.status === 'SUCCEEDED' || job.status === 'CANCELLED') {
      return { jobId: id, status: job.status as AnalysisJobStatus, retryAfterMs: null };
    }
    const code = typeof body.code === 'string' && body.code ? body.code.slice(0, 80) : 'ANALYSIS_ERROR';
    const message =
      typeof body.message === 'string' && body.message
        ? body.message.slice(0, 2000)
        : 'El trabajo de análisis falló sin detalle.';
    const retryable = body.retryable === true;
    const attempts = Math.max(1, job.attemptCount);
    if (retryable && attempts < job.maxAttempts) {
      const retryAfterMs = Math.min(1000 * 2 ** (attempts - 1), 10_000);
      await this.prisma.analysisJob.update({
        where: { id },
        data: {
          status: 'RETRY_WAIT',
          errorCode: code,
          errorMessage: message,
          availableAt: new Date(Date.now() + retryAfterMs),
          heartbeatAt: new Date(),
        },
      });
      return { jobId: id, status: 'RETRY_WAIT', retryAfterMs };
    }

    await this.prisma.analysisJob.update({
      where: { id },
      data: {
        status: 'FAILED',
        errorCode: code,
        errorMessage: message,
        finishedAt: new Date(),
        heartbeatAt: new Date(),
      },
    });
    return { jobId: id, status: 'FAILED', retryAfterMs: null };
  }

  async listPredictions(
    query: ListPredictionsQuery,
  ): Promise<PaginatedResponse<PredictionSummary>> {
    const { page, pageSize, skip, take } = paginationMeta(query);
    const where: Prisma.PredictionWhereInput = query.fixtureId
      ? { fixtureId: query.fixtureId }
      : {};
    const [total, rows] = await Promise.all([
      this.prisma.prediction.count({ where }),
      this.prisma.prediction.findMany({
        where,
        orderBy: { generatedAt: 'desc' },
        skip,
        take,
        include: {
          modelVersion: true,
          fixture: { include: jobFixtureInclude },
        },
      }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        fixtureId: row.fixtureId,
        analysisJobId: row.analysisJobId,
        predictionCutoff: row.predictionCutoff.toISOString(),
        generatedAt: row.generatedAt.toISOString(),
        probabilities: parseProbabilities(row.probabilities),
        featureSetVersion: row.featureSetVersion,
        dataQuality: parseDataQuality(row.dataQuality),
        model: toModelRef(row.modelVersion),
        fixture: row.fixture ? mapFixtureBrief(row.fixture) : null,
      })),
      total,
      page,
      pageSize,
    };
  }

  async getPrediction(id: string): Promise<PredictionDetail> {
    const row = await this.prisma.prediction.findUnique({
      where: { id },
      include: {
        modelVersion: true,
        fixture: { include: jobFixtureInclude },
        analysisJob: true,
        explanations: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!row) {
      throw new NotFoundException({
        code: 'PREDICTION_NOT_FOUND',
        message: `No existe la predicción ${id}.`,
      });
    }
    const result = parseResultPayload(row.analysisJob?.resultPayload);
    const sources = result?.sources ?? [];
    let explanations = row.explanations.map((explanation) => mapExplanation(explanation, sources));
    if (explanations.length === 0 && row.analysisJobId) {
      const related = await this.prisma.aiExplanation.findMany({
        where: { analysisJobId: row.analysisJobId },
        orderBy: { createdAt: 'desc' },
      });
      explanations = related.map((explanation) => mapExplanation(explanation, sources));
    }
    return {
      id: row.id,
      fixtureId: row.fixtureId,
      analysisJobId: row.analysisJobId,
      predictionCutoff: row.predictionCutoff.toISOString(),
      generatedAt: row.generatedAt.toISOString(),
      probabilities: parseProbabilities(row.probabilities),
      featureSetVersion: row.featureSetVersion,
      dataQuality: parseDataQuality(row.dataQuality),
      model: toModelRef(row.modelVersion),
      fixture: row.fixture ? mapFixtureBrief(row.fixture) : null,
      result,
      assumptions: row.assumptions,
      explanations,
    };
  }

  async listModelVersions(): Promise<{ items: ModelVersionItem[] }> {
    const rows = await this.prisma.modelVersion.findMany({
      orderBy: [{ name: 'asc' }, { version: 'desc' }],
      include: { _count: { select: { predictions: true } } },
    });
    const items: ModelVersionItem[] = rows.map((row) => ({
      ...toModelRef(row),
      parameters: row.parameters ?? null,
      datasetRef: row.datasetRef,
      predictionsCount: row._count.predictions,
      createdAt: row.createdAt.toISOString(),
    }));
    return { items };
  }

  async listEvaluations(
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<EvaluationRunItem>> {
    const { page, pageSize, skip, take } = paginationMeta(query);
    const [total, rows] = await Promise.all([
      this.prisma.evaluationRun.count(),
      this.prisma.evaluationRun.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        competitionKey: row.competitionKey,
        modelName: row.modelName,
        modelVersion: row.modelVersion,
        modelType: row.modelType,
        parameters: jsonObject(row.parameters),
        metrics: row.metrics as unknown as EvaluationRunItem['metrics'],
        segments: row.segments as unknown as EvaluationRunItem['segments'],
        sampleSize: row.sampleSize,
        datasetRef: row.datasetRef,
        periodFrom: row.periodFrom?.toISOString() ?? null,
        periodTo: row.periodTo?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
      total,
      page,
      pageSize,
    };
  }

  async uploadEvaluation(body: unknown): Promise<EvaluationRunItem> {
    if (typeof body !== 'object' || body === null) {
      throw new BadRequestException({
        code: 'INVALID_EVALUATION',
        message: 'El cuerpo de la evaluación debe ser un objeto JSON.',
      });
    }
    const input = body as Record<string, unknown>;
    const name = typeof input.name === 'string' && input.name.trim() ? input.name.trim() : '';
    const modelName =
      typeof input.modelName === 'string' && input.modelName.trim() ? input.modelName.trim() : '';
    const modelVersion =
      typeof input.modelVersion === 'string' && input.modelVersion.trim()
        ? input.modelVersion.trim()
        : '';
    const metrics = jsonObject(input.metrics);
    if (!name || !modelName || !modelVersion || !metrics) {
      throw new BadRequestException({
        code: 'INVALID_EVALUATION',
        message: 'name, modelName, modelVersion y metrics son obligatorios.',
      });
    }
    const parseDate = (value: unknown): Date | null => {
      if (typeof value !== 'string') return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    };
    const created = await this.prisma.evaluationRun.create({
      data: {
        name,
        competitionKey: typeof input.competitionKey === 'string' ? input.competitionKey : null,
        modelName,
        modelVersion,
        modelType: typeof input.modelType === 'string' ? input.modelType : 'statistical',
        parameters: (jsonObject(input.parameters) ?? {}) as Prisma.InputJsonValue,
        metrics: metrics as Prisma.InputJsonValue,
        segments: (input.segments ?? null) as Prisma.InputJsonValue,
        sampleSize:
          typeof input.sampleSize === 'number' && Number.isFinite(input.sampleSize)
            ? Math.max(0, Math.round(input.sampleSize))
            : 0,
        datasetRef: typeof input.datasetRef === 'string' ? input.datasetRef : null,
        periodFrom: parseDate(input.periodFrom),
        periodTo: parseDate(input.periodTo),
      },
    });
    return {
      id: created.id,
      name: created.name,
      competitionKey: created.competitionKey,
      modelName: created.modelName,
      modelVersion: created.modelVersion,
      modelType: created.modelType,
      parameters: jsonObject(created.parameters),
      metrics: created.metrics as unknown as EvaluationRunItem['metrics'],
      segments: created.segments as unknown as EvaluationRunItem['segments'],
      sampleSize: created.sampleSize,
      datasetRef: created.datasetRef,
      periodFrom: created.periodFrom?.toISOString() ?? null,
      periodTo: created.periodTo?.toISOString() ?? null,
      createdAt: created.createdAt.toISOString(),
    };
  }
}
