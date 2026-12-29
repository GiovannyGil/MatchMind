import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateIngestionRunRequest,
  CreateIngestionRunResponse,
  IngestionMode,
  IngestionRunDetail,
  IngestionRunError,
  IngestionRunStatus,
  IngestionRunSummary,
  PaginatedResponse,
  ProviderDescriptor,
} from '@matchmind/shared-types';
import type { Prisma } from '../generated/prisma/client.js';
import { AnalyticsRunnerService, type CommandResult } from '../common/services/analytics-runner.service.js';
import { paginationMeta, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { PrismaService } from '../database/prisma.service.js';
import { ProvidersService } from '../providers/providers.service.js';
import { parseIngestionPayload } from './ingestion-payload.validator.js';

export interface ListIngestionRunsQuery extends PaginationQueryDto {
  provider?: string;
  status?: string;
}

interface ImportCounters {
  inserted: number;
  updated: number;
  skipped: number;
  failed: number;
  fixturesInserted: number;
  fixturesUpdated: number;
  fixturesSkipped: number;
}

interface DryRunSummaryInput {
  filesProcessed?: number;
  competitions?: number;
  seasons?: number;
  teams?: number;
  matchesRead?: number;
  matchesFinished?: number;
  matchesScheduled?: number;
  issues?: number;
  issueSamples?: Array<Record<string, unknown>>;
  durationMs?: number;
}

type RunRow = {
  id: string;
  providerKey: string;
  mode: string;
  status: string;
  filesProcessed: number;
  competitionsCount: number;
  seasonsCount: number;
  teamsCount: number;
  matchesRead: number;
  matchesFinished: number;
  matchesScheduled: number;
  recordsInserted: number;
  recordsUpdated: number;
  recordsSkipped: number;
  recordsFailed: number;
  issuesCount: number;
  errorCode: string | null;
  errorMessage: string | null;
  durationMs: number | null;
  requestedAt: Date;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  parameters?: unknown;
  summary?: unknown;
};

function toRunSummary(run: RunRow): IngestionRunSummary {
  return {
    id: run.id,
    providerKey: run.providerKey,
    mode: (run.mode === 'DRY_RUN' ? 'DRY_RUN' : 'FULL') as IngestionMode,
    status: run.status as IngestionRunStatus,
    filesProcessed: run.filesProcessed,
    competitions: run.competitionsCount,
    seasons: run.seasonsCount,
    teams: run.teamsCount,
    matchesRead: run.matchesRead,
    matchesFinished: run.matchesFinished,
    matchesScheduled: run.matchesScheduled,
    recordsInserted: run.recordsInserted,
    recordsUpdated: run.recordsUpdated,
    recordsSkipped: run.recordsSkipped,
    recordsFailed: run.recordsFailed,
    issuesCount: run.issuesCount,
    errorCode: run.errorCode,
    errorMessage: run.errorMessage,
    durationMs: run.durationMs,
    requestedAt: run.requestedAt.toISOString(),
    startedAt: run.startedAt?.toISOString() ?? null,
    finishedAt: run.finishedAt?.toISOString() ?? null,
    createdAt: run.createdAt.toISOString(),
    updatedAt: run.updatedAt.toISOString(),
  };
}

function jsonObject(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly providers: ProvidersService,
    private readonly analyticsRunner: AnalyticsRunnerService,
  ) {}

  async createRun(dto: CreateIngestionRunRequest): Promise<CreateIngestionRunResponse> {
    const descriptor = await this.providers.getDescriptor(dto.provider);
    if (!descriptor.configured || descriptor.decision === 'REJECTED') {
      throw new BadRequestException({
        code: 'PROVIDER_NOT_CONFIGURED',
        message: `El proveedor ${descriptor.key} no está habilitado o configurado.`,
      });
    }

    if (dto.competitions) {
      const unknown = dto.competitions.filter(
        (key) => !descriptor.availableCompetitions.includes(key),
      );
      if (unknown.length > 0) {
        throw new BadRequestException({
          code: 'INVALID_COMPETITION',
          message: `Competiciones no soportadas: ${unknown.join(', ')}.`,
          details: [descriptor.availableCompetitions],
        });
      }
    }
    if (dto.seasons) {
      const unknown = dto.seasons.filter((season) => !descriptor.seasons.includes(season));
      if (unknown.length > 0) {
        throw new BadRequestException({
          code: 'INVALID_SEASON',
          message: `Temporadas no soportadas: ${unknown.join(', ')}.`,
          details: [descriptor.seasons],
        });
      }
    }

    const active = await this.prisma.ingestionRun.findFirst({
      where: { providerKey: descriptor.key, status: { in: ['PENDING', 'RUNNING'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (active) {
      throw new ConflictException({
        code: 'INGESTION_ALREADY_RUNNING',
        message: `Ya existe una importación en curso para ${descriptor.key} (${active.id}).`,
        details: [{ runId: active.id }],
      });
    }

    const provider = await this.providers.registerDescriptor(descriptor);
    const mode: IngestionMode = dto.dryRun ? 'DRY_RUN' : 'FULL';
    const parameters = {
      competitions: dto.competitions ?? null,
      seasons: dto.seasons ?? null,
      dryRun: Boolean(dto.dryRun),
    };

    const run = await this.prisma.ingestionRun.create({
      data: {
        id: `ing_${randomUUID()}`,
        providerId: provider.id,
        providerKey: descriptor.key,
        mode,
        status: 'RUNNING',
        parameters: parameters as Prisma.InputJsonValue,
        startedAt: new Date(),
      },
    });

    const args = ['-m', 'matchmind.cli', 'ingest', '--provider', descriptor.key, '--run-id', run.id];
    if (dto.competitions && dto.competitions.length > 0) {
      args.push('--competition', dto.competitions.join(','));
    }
    if (dto.seasons && dto.seasons.length > 0) {
      args.push('--seasons', dto.seasons.join(','));
    }
    if (dto.dryRun) args.push('--dry-run');

    this.analyticsRunner.spawnAnalyticsTask(args, {
      timeoutMs: 900_000,
      onExit: (result) => {
        void this.handleProcessExit(run.id, result).catch((error: unknown) => {
          this.logger.error(
            `No se pudo registrar el fin de la importación ${run.id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        });
      },
    });

    return { runId: run.id, status: 'RUNNING', mode };
  }

  private async handleProcessExit(runId: string, result: CommandResult): Promise<void> {
    const run = await this.prisma.ingestionRun.findUnique({ where: { id: runId } });
    if (!run || run.status === 'COMPLETED' || run.status === 'FAILED') return;

    const code = result.timedOut ? 'INGESTION_TIMEOUT' : 'INGESTION_WORKER_FAILED';
    const detail = `${result.stderr.slice(-300)} ${result.stdout.slice(-400)}`.trim();
    const message = result.timedOut
      ? 'La importación excedió el tiempo máximo permitido (900 s).'
      : `El proceso de importación terminó sin confirmar la ejecución (código ${String(result.exitCode)}). ${detail}`.trim();
    await this.failRun(runId, { code, message });
  }

  async listRuns(
    query: ListIngestionRunsQuery,
  ): Promise<PaginatedResponse<IngestionRunSummary>> {
    const { page, pageSize, skip, take } = paginationMeta(query);
    const where: Prisma.IngestionRunWhereInput = {
      ...(query.provider ? { providerKey: query.provider } : {}),
      ...(query.status ? { status: query.status.toUpperCase() } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.ingestionRun.count({ where }),
      this.prisma.ingestionRun.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
    ]);
    return { items: rows.map((row) => toRunSummary(row)), total, page, pageSize };
  }

  async getRun(id: string): Promise<IngestionRunDetail> {
    const run = await this.prisma.ingestionRun.findUnique({
      where: { id },
      include: { errors: { orderBy: { createdAt: 'asc' }, take: 500 } },
    });
    if (!run) {
      throw new NotFoundException({
        code: 'INGESTION_RUN_NOT_FOUND',
        message: `No existe la ejecución de importación ${id}.`,
      });
    }
    const errors: IngestionRunError[] = run.errors.map((error) => ({
      id: error.id,
      stage: error.stage,
      code: error.code,
      message: error.message,
      details: error.details ?? null,
      sourceRef: error.sourceRef,
      createdAt: error.createdAt.toISOString(),
    }));
    return {
      ...toRunSummary(run),
      parameters: jsonObject(run.parameters),
      summary: run.summary ?? null,
      errors,
    };
  }

  async markDryRunDone(id: string, body: unknown): Promise<IngestionRunDetail> {
    const run = await this.prisma.ingestionRun.findUnique({ where: { id } });
    if (!run) {
      throw new NotFoundException({
        code: 'INGESTION_RUN_NOT_FOUND',
        message: `No existe la ejecución de importación ${id}.`,
      });
    }
    if (run.status === 'COMPLETED') return this.getRun(id);

    const summary = jsonObject(body) ?? {};
    const input = summary as DryRunSummaryInput;
    const issues = Math.max(0, Number(input.issues ?? 0) || 0);
    const samples = Array.isArray(input.issueSamples) ? input.issueSamples.slice(0, 100) : [];
    const finishedAt = new Date();
    const durationMs =
      typeof input.durationMs === 'number' && Number.isFinite(input.durationMs)
        ? Math.round(input.durationMs)
        : finishedAt.getTime() - (run.startedAt ?? run.createdAt).getTime();

    await this.prisma.$transaction(async (tx) => {
      await tx.ingestionError.deleteMany({ where: { runId: id } });
      for (const [index, sample] of samples.entries()) {
        await tx.ingestionError.create({
          data: {
            runId: id,
            stage: typeof sample.stage === 'string' ? sample.stage : 'validation',
            code: typeof sample.code === 'string' ? sample.code : 'INGESTION_ISSUE',
            message:
              typeof sample.message === 'string' ? sample.message.slice(0, 2000) : 'Incidencia',
            details: { index } as Prisma.InputJsonValue,
          },
        });
      }
      await tx.ingestionRun.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          mode: 'DRY_RUN',
          filesProcessed: Math.max(0, Number(input.filesProcessed ?? 0) || 0),
          competitionsCount: Math.max(0, Number(input.competitions ?? 0) || 0),
          seasonsCount: Math.max(0, Number(input.seasons ?? 0) || 0),
          teamsCount: Math.max(0, Number(input.teams ?? 0) || 0),
          matchesRead: Math.max(0, Number(input.matchesRead ?? 0) || 0),
          matchesFinished: Math.max(0, Number(input.matchesFinished ?? 0) || 0),
          matchesScheduled: Math.max(0, Number(input.matchesScheduled ?? 0) || 0),
          recordsInserted: 0,
          recordsUpdated: 0,
          recordsSkipped: 0,
          recordsFailed: issues,
          issuesCount: issues,
          summary: summary as Prisma.InputJsonValue,
          durationMs,
          finishedAt,
          errorCode: null,
          errorMessage: null,
        },
      });
    });
    return this.getRun(id);
  }

  async failRun(
    id: string,
    body: { code?: unknown; message?: unknown; retryable?: unknown },
  ): Promise<IngestionRunDetail> {
    const run = await this.prisma.ingestionRun.findUnique({ where: { id } });
    if (!run) {
      throw new NotFoundException({
        code: 'INGESTION_RUN_NOT_FOUND',
        message: `No existe la ejecución de importación ${id}.`,
      });
    }
    if (run.status === 'COMPLETED') return this.getRun(id);

    const code = typeof body.code === 'string' && body.code ? body.code.slice(0, 80) : 'INGESTION_ERROR';
    const message =
      typeof body.message === 'string' && body.message
        ? body.message.slice(0, 2000)
        : 'La importación falló sin detalle adicional.';
    const finishedAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.ingestionError.create({
        data: {
          runId: id,
          stage: 'run',
          code,
          message,
          details: { retryable: Boolean(body.retryable) } as Prisma.InputJsonValue,
        },
      });
      await tx.ingestionRun.update({
        where: { id },
        data: {
          status: 'FAILED',
          errorCode: code,
          errorMessage: message,
          finishedAt,
          durationMs: finishedAt.getTime() - (run.startedAt ?? run.createdAt).getTime(),
        },
      });
    });
    return this.getRun(id);
  }

  /** Recibe el payload normalizado de Python y persiste de forma idempotente vía Prisma. */
  async importPayload(
    rawBody: unknown,
  ): Promise<{
    runId: string;
    recordsInserted: number;
    recordsUpdated: number;
    recordsSkipped: number;
    recordsFailed: number;
    fixturesInserted: number;
    fixturesUpdated: number;
    fixturesSkipped: number;
  }> {
    if (typeof rawBody !== 'object' || rawBody === null) {
      throw new BadRequestException({
        code: 'INVALID_INGESTION_PAYLOAD',
        message: 'El cuerpo debe incluir runId y payload.',
      });
    }
    const body = rawBody as { runId?: unknown; payload?: unknown };
    const payload = parseIngestionPayload(body.payload);
    const requestedRunId =
      typeof body.runId === 'string' && body.runId.trim().length > 0 ? body.runId.trim() : null;

    let descriptor: ProviderDescriptor | null;
    try {
      descriptor = await this.providers.getDescriptor(payload.providerKey);
    } catch {
      descriptor = null;
    }

    let runId = requestedRunId;
    if (runId) {
      const run = await this.prisma.ingestionRun.findUnique({ where: { id: runId } });
      if (!run) {
        throw new NotFoundException({
          code: 'INGESTION_RUN_NOT_FOUND',
          message: `No existe la ejecución de importación ${runId}.`,
        });
      }
      if (run.providerKey !== payload.providerKey) {
        throw new BadRequestException({
          code: 'PROVIDER_MISMATCH',
          message: `La ejecución ${runId} pertenece a ${run.providerKey}, no a ${payload.providerKey}.`,
        });
      }
      if (run.status === 'COMPLETED') {
        return {
          runId,
          recordsInserted: 0,
          recordsUpdated: 0,
          recordsSkipped: run.recordsSkipped,
          recordsFailed: 0,
          fixturesInserted: 0,
          fixturesUpdated: 0,
          fixturesSkipped: 0,
        };
      }
    }

    const startedAt = new Date();
    const provider = await this.registerProviderForPayload(payload.providerKey, descriptor);

    if (!runId) {
      runId = `ing_${randomUUID()}`;
      await this.prisma.ingestionRun.create({
        data: {
          id: runId,
          providerId: provider.id,
          providerKey: payload.providerKey,
          mode: 'FULL',
          status: 'RUNNING',
          parameters: { source: 'cli', competitions: null, seasons: null } as Prisma.InputJsonValue,
          startedAt,
        },
      });
    }

    const effectiveRunId = runId;
    const license = descriptor?.licenseName ?? provider.license ?? null;
    const counters: ImportCounters = {
      inserted: 0,
      updated: 0,
      skipped: 0,
      failed: payload.issues.length,
      fixturesInserted: 0,
      fixturesUpdated: 0,
      fixturesSkipped: 0,
    };

    try {
      await this.prisma.$transaction(
        async (tx) => {
          const existingMappings = await tx.providerMapping.findMany({
            where: { providerId: provider.id },
          });
          const mapping = new Map<string, string>();
          for (const row of existingMappings) {
            mapping.set(`${row.entityType}:${row.externalId}`, row.internalId);
          }

          const setMapping = async (
            entityType: string,
            externalId: string,
            internalId: string,
          ): Promise<void> => {
            mapping.set(`${entityType}:${externalId}`, internalId);
            await tx.providerMapping.upsert({
              where: {
                providerId_entityType_externalId: {
                  providerId: provider.id,
                  entityType,
                  externalId,
                },
              },
              create: { providerId: provider.id, entityType, externalId, internalId },
              update: { internalId },
            });
          };

          // Competiciones
          for (const competition of payload.competitions) {
            const existingId = mapping.get(`competition:${competition.externalId}`);
            let existing = existingId
              ? await tx.competition.findUnique({ where: { id: existingId } })
              : null;
            if (!existing && !existingId) {
              // Reutiliza una competición ya importada por otro proveedor con la misma clave
              // externa (p. ej. ESPN/OpenFootball comparten 'mx.1') para no dividir sus datos.
              const sharedMapping = await tx.providerMapping.findFirst({
                where: {
                  entityType: 'competition',
                  externalId: competition.externalId,
                  providerId: { not: provider.id },
                },
                orderBy: { createdAt: 'asc' },
              });
              if (sharedMapping) {
                existing = await tx.competition.findUnique({
                  where: { id: sharedMapping.internalId },
                });
                if (existing) {
                  await setMapping('competition', competition.externalId, existing.id);
                }
              }
            }
            if (existing) {
              const changed =
                existing.name !== competition.name ||
                existing.country !== competition.country ||
                existing.type !== competition.type;
              if (changed) {
                await tx.competition.update({
                  where: { id: existing.id },
                  data: {
                    name: competition.name,
                    country: competition.country,
                    type: competition.type,
                  },
                });
                counters.updated += 1;
              } else {
                counters.skipped += 1;
              }
              continue;
            }
            const created = await tx.competition.create({
              data: {
                name: competition.name,
                country: competition.country,
                type: competition.type,
              },
            });
            await setMapping('competition', competition.externalId, created.id);
            counters.inserted += 1;
          }

          // Temporadas
          for (const season of payload.seasons) {
            const competitionId = mapping.get(`competition:${season.competitionExternalId}`);
            if (!competitionId) {
              throw new BadRequestException({
                code: 'INVALID_INGESTION_PAYLOAD',
                message: `La temporada ${season.externalId} referencia una competición no mapeada.`,
              });
            }
            const existingId = mapping.get(`season:${season.externalId}`);
            let existing = existingId
              ? await tx.season.findUnique({ where: { id: existingId } })
              : await tx.season.findUnique({
                  where: { competitionId_label: { competitionId, label: season.label } },
                });
            if (!existing) {
              existing = await tx.season.create({
                data: {
                  competitionId,
                  label: season.label,
                  startDate: season.startDate ? new Date(`${season.startDate}T00:00:00.000Z`) : null,
                  endDate: season.endDate ? new Date(`${season.endDate}T00:00:00.000Z`) : null,
                },
              });
              await setMapping('season', season.externalId, existing.id);
              counters.inserted += 1;
              continue;
            }
            if (!existingId) {
              await setMapping('season', season.externalId, existing.id);
            }
            const startDate = season.startDate ? new Date(`${season.startDate}T00:00:00.000Z`) : null;
            const endDate = season.endDate ? new Date(`${season.endDate}T00:00:00.000Z`) : null;
            const changed =
              existing.competitionId !== competitionId ||
              existing.startDate?.getTime() !== startDate?.getTime() ||
              existing.endDate?.getTime() !== endDate?.getTime();
            if (changed) {
              await tx.season.update({
                where: { id: existing.id },
                data: { competitionId, startDate, endDate },
              });
              counters.updated += 1;
            } else {
              counters.skipped += 1;
            }
          }

          // Equipos
          for (const team of payload.teams) {
            const existingId = mapping.get(`team:${team.externalId}`);
            let existing = existingId
              ? await tx.team.findUnique({ where: { id: existingId } })
              : await tx.team.findFirst({ where: { name: team.name, country: team.country } });
            if (!existing) {
              existing = await tx.team.create({
                data: { name: team.name, country: team.country },
              });
              await setMapping('team', team.externalId, existing.id);
              counters.inserted += 1;
              continue;
            }
            if (!existingId) {
              await setMapping('team', team.externalId, existing.id);
            }
            const changed = existing.name !== team.name || existing.country !== team.country;
            if (changed) {
              await tx.team.update({
                where: { id: existing.id },
                data: { name: team.name, country: team.country },
              });
              counters.updated += 1;
            } else {
              counters.skipped += 1;
            }
          }

          // Partidos
          for (const fixture of payload.fixtures) {
            const competitionId = mapping.get(`competition:${fixture.competitionExternalId}`);
            const seasonId = mapping.get(`season:${fixture.seasonExternalId}`);
            const homeTeamId = mapping.get(`team:${fixture.homeTeamExternalId}`);
            const awayTeamId = mapping.get(`team:${fixture.awayTeamExternalId}`);
            if (!competitionId || !seasonId || !homeTeamId || !awayTeamId) {
              counters.failed += 1;
              continue;
            }
            const scheduledAt = new Date(fixture.scheduledAt);
            const observedAt = new Date(fixture.observedAt);
            const existingId = mapping.get(`fixture:${fixture.externalId}`);
            const existing = existingId
              ? await tx.fixture.findUnique({ where: { id: existingId } })
              : null;

            if (!existing) {
              const created = await tx.fixture.create({
                data: {
                  competitionId,
                  seasonId,
                  homeTeamId,
                  awayTeamId,
                  scheduledAt,
                  status: fixture.status,
                  homeScore: fixture.homeScore,
                  awayScore: fixture.awayScore,
                  round: fixture.round,
                  sourceUrl: fixture.sourceUrl,
                },
              });
              mapping.set(`fixture:${fixture.externalId}`, created.id);
              await tx.providerMapping.create({
                data: {
                  providerId: provider.id,
                  entityType: 'fixture',
                  externalId: fixture.externalId,
                  internalId: created.id,
                  metadata: {
                    observedAt: observedAt.toISOString(),
                    sourceUrl: fixture.sourceUrl,
                  } as Prisma.InputJsonValue,
                },
              });
              counters.inserted += 1;
              counters.fixturesInserted += 1;
              continue;
            }

            // Regla de integridad: un resultado confirmado no se degrada a programado/sin marcador.
            const preserveConfirmedResult =
              existing.status === 'FINISHED' &&
              existing.homeScore !== null &&
              existing.awayScore !== null &&
              fixture.status !== 'FINISHED';

            const next = preserveConfirmedResult
              ? {
                  competitionId,
                  seasonId,
                  homeTeamId,
                  awayTeamId,
                  scheduledAt,
                  status: existing.status,
                  homeScore: existing.homeScore,
                  awayScore: existing.awayScore,
                  round: fixture.round ?? existing.round,
                  sourceUrl: fixture.sourceUrl ?? existing.sourceUrl,
                }
              : {
                  competitionId,
                  seasonId,
                  homeTeamId,
                  awayTeamId,
                  scheduledAt,
                  status: fixture.status,
                  homeScore: fixture.homeScore,
                  awayScore: fixture.awayScore,
                  round: fixture.round ?? existing.round,
                  sourceUrl: fixture.sourceUrl ?? existing.sourceUrl,
                };

            const changed =
              existing.competitionId !== next.competitionId ||
              existing.seasonId !== next.seasonId ||
              existing.homeTeamId !== next.homeTeamId ||
              existing.awayTeamId !== next.awayTeamId ||
              existing.scheduledAt.getTime() !== next.scheduledAt.getTime() ||
              existing.status !== next.status ||
              existing.homeScore !== next.homeScore ||
              existing.awayScore !== next.awayScore ||
              existing.round !== next.round ||
              existing.sourceUrl !== next.sourceUrl;

            if (changed) {
              await tx.fixture.update({ where: { id: existing.id }, data: next });
              await tx.providerMapping.update({
                where: {
                  providerId_entityType_externalId: {
                    providerId: provider.id,
                    entityType: 'fixture',
                    externalId: fixture.externalId,
                  },
                },
                data: {
                  metadata: {
                    observedAt: observedAt.toISOString(),
                    sourceUrl: fixture.sourceUrl,
                  } as Prisma.InputJsonValue,
                },
              });
              counters.updated += 1;
              counters.fixturesUpdated += 1;
            } else {
              counters.skipped += 1;
              counters.fixturesSkipped += 1;
            }
          }

          // Recursos originales (referencia, hash y metadatos de captura)
          for (const raw of payload.rawRecords) {
            const existing = await tx.rawDataRecord.findFirst({
              where: {
                providerId: provider.id,
                entityType: raw.entityType,
                externalId: raw.externalId,
              },
            });
            const observedAt = new Date(raw.retrievedAt);
            if (!existing) {
              await tx.rawDataRecord.create({
                data: {
                  providerId: provider.id,
                  externalId: raw.externalId,
                  entityType: raw.entityType,
                  sourceUrl: raw.sourceUrl,
                  contentHash: raw.contentHash,
                  format: raw.format,
                  storageRef: raw.storageRef,
                  observedAt,
                  license,
                },
              });
            } else if (
              existing.contentHash !== raw.contentHash ||
              existing.sourceUrl !== raw.sourceUrl ||
              existing.storageRef !== raw.storageRef
            ) {
              await tx.rawDataRecord.update({
                where: { id: existing.id },
                data: {
                  sourceUrl: raw.sourceUrl,
                  contentHash: raw.contentHash,
                  format: raw.format,
                  storageRef: raw.storageRef,
                  observedAt,
                  license,
                },
              });
            }
          }

          // Incidencias reportadas por el pipeline (se conservan hasta 500 por ejecución)
          await tx.ingestionError.deleteMany({
            where: { runId: effectiveRunId, stage: { not: 'run' } },
          });
          for (const issue of payload.issues.slice(0, 500)) {
            await tx.ingestionError.create({
              data: {
                runId: effectiveRunId,
                stage: issue.stage,
                code: issue.code,
                message: issue.message.slice(0, 2000),
                details: issue.details as Prisma.InputJsonValue,
                sourceRef: issue.sourceRef,
              },
            });
          }
        },
        { maxWait: 20_000, timeout: 600_000 },
      );
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw error;
    }

    const finishedAt = new Date();
    const matchesFinished = payload.fixtures.filter((f) => f.status === 'FINISHED').length;
    const finished = counters.fixturesInserted + counters.fixturesUpdated + counters.fixturesSkipped + payload.issues.length;

    await this.prisma.ingestionRun.update({
      where: { id: effectiveRunId },
      data: {
        status: 'COMPLETED',
        providerId: provider.id,
        filesProcessed: payload.rawRecords.length,
        competitionsCount: payload.competitions.length,
        seasonsCount: payload.seasons.length,
        teamsCount: payload.teams.length,
        matchesRead: payload.fixtures.length + payload.issues.length,
        matchesFinished,
        matchesScheduled: payload.fixtures.length - matchesFinished,
        recordsInserted: counters.inserted,
        recordsUpdated: counters.updated,
        recordsSkipped: counters.skipped,
        recordsFailed: counters.failed,
        issuesCount: payload.issues.length,
        summary: {
          fixtures: {
            inserted: counters.fixturesInserted,
            updated: counters.fixturesUpdated,
            skipped: counters.fixturesSkipped,
            considered: finished,
          },
          rawRecords: payload.rawRecords.length,
        } as Prisma.InputJsonValue,
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        finishedAt,
        errorCode: null,
        errorMessage: null,
      },
    });

    return {
      runId: effectiveRunId,
      recordsInserted: counters.inserted,
      recordsUpdated: counters.updated,
      recordsSkipped: counters.skipped,
      recordsFailed: counters.failed,
      fixturesInserted: counters.fixturesInserted,
      fixturesUpdated: counters.fixturesUpdated,
      fixturesSkipped: counters.fixturesSkipped,
    };
  }

  private async registerProviderForPayload(
    providerKey: string,
    descriptor: ProviderDescriptor | null,
  ) {
    if (descriptor) return this.providers.registerDescriptor(descriptor);
    const fallback = {
      name: providerKey,
      kind: 'unknown',
      description: `Proveedor ${providerKey}`,
      homepageUrl: '',
      license: 'unknown',
      termsUrl: null,
      commercialUseAllowed: null,
      mlTrainingAllowed: null,
      redistributionAllowed: null,
      decision: 'NEEDS_REVIEW',
      isActive: true,
    };
    return this.prisma.provider.upsert({
      where: { key: providerKey },
      create: { key: providerKey, ...fallback },
      update: {},
    });
  }
}
