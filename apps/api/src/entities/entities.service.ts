import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CompetitionItem,
  FixtureBrief,
  FixtureDetail,
  FixtureItem,
  FormMatch,
  OverviewResponse,
  PaginatedResponse,
  SeasonItem,
  TeamDetail,
  TeamFormSummary,
  TeamItem,
} from '@matchmind/shared-types';
import type { Prisma } from '../generated/prisma/client.js';
import { paginationMeta, type PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { PrismaService } from '../database/prisma.service.js';

export interface ListFixturesQuery extends PaginationQueryDto {
  competitionId?: string;
  competitionIds?: string;
  country?: string;
  type?: string;
  seasonId?: string;
  teamId?: string;
  status?: string;
  search?: string;
  order?: 'asc' | 'desc';
  upcoming?: boolean;
}

export interface ListTeamsQuery extends PaginationQueryDto {
  search?: string;
  country?: string;
}

export interface ListSeasonsQuery extends PaginationQueryDto {
  competitionId?: string;
  competitionIds?: string;
  country?: string;
  type?: string;
}

export interface ListCompetitionsQuery extends PaginationQueryDto {
  search?: string;
  country?: string;
  type?: string;
}

const FORM_WINDOW = 10;

const fixtureInclude = {
  competition: { select: { id: true, name: true, country: true, type: true } },
  season: { select: { id: true, label: true, competitionId: true } },
  homeTeam: { select: { id: true, name: true, country: true } },
  awayTeam: { select: { id: true, name: true, country: true } },
} satisfies Prisma.FixtureInclude;

type FixtureWithRelations = Prisma.FixtureGetPayload<{ include: typeof fixtureInclude }>;

function mapFixtureBrief(fixture: FixtureWithRelations): FixtureBrief {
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

function mapFixture(fixture: FixtureWithRelations): FixtureItem {
  return {
    ...mapFixtureBrief(fixture),
    competitionId: fixture.competitionId,
    seasonId: fixture.seasonId,
    homeTeamId: fixture.homeTeamId,
    awayTeamId: fixture.awayTeamId,
    round: fixture.round,
    sourceUrl: fixture.sourceUrl,
    createdAt: fixture.createdAt.toISOString(),
    updatedAt: fixture.updatedAt.toISOString(),
  };
}

function jsonObject(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

@Injectable()
export class EntitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async listCompetitions(
    query: ListCompetitionsQuery,
  ): Promise<PaginatedResponse<CompetitionItem>> {
    const { page, pageSize, skip, take } = paginationMeta(query);
    const where: Prisma.CompetitionWhereInput = {
      ...(query.search ? { name: { contains: query.search } } : {}),
      ...(query.country ? { country: query.country } : {}),
      ...(query.type ? { type: query.type.toUpperCase() } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.competition.count({ where }),
      this.prisma.competition.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take,
        include: { _count: { select: { seasons: true, fixtures: true } } },
      }),
    ]);
    const ids = rows.map((row) => row.id);
    const mappings =
      ids.length > 0
        ? await this.prisma.providerMapping.findMany({
            where: { entityType: 'competition', internalId: { in: ids } },
            select: { internalId: true, externalId: true },
          })
        : [];
    const externalByInternal = new Map<string, string[]>();
    for (const mapping of mappings) {
      const list = externalByInternal.get(mapping.internalId) ?? [];
      list.push(mapping.externalId);
      externalByInternal.set(mapping.internalId, list);
    }
    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        country: row.country,
        type: row.type,
        seasonsCount: row._count.seasons,
        fixturesCount: row._count.fixtures,
        externalIds: externalByInternal.get(row.id) ?? [],
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
      total,
      page,
      pageSize,
    };
  }

  async listSeasons(query: ListSeasonsQuery): Promise<PaginatedResponse<SeasonItem>> {
    const { page, pageSize, skip, take } = paginationMeta(query);
    const requestedCompetitionIds = [
      ...(query.competitionId ? [query.competitionId] : []),
      ...(query.competitionIds
        ? query.competitionIds
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : []),
    ];
    const where: Prisma.SeasonWhereInput = {
      ...(requestedCompetitionIds.length > 0
        ? { competitionId: { in: requestedCompetitionIds } }
        : {}),
      ...(query.country || query.type
        ? {
            competition: {
              ...(query.country ? { country: query.country } : {}),
              ...(query.type ? { type: query.type.toUpperCase() } : {}),
            },
          }
        : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.season.count({ where }),
      this.prisma.season.findMany({
        where,
        orderBy: [{ competition: { name: 'asc' } }, { label: 'desc' }],
        skip,
        take,
        include: {
          competition: { select: { id: true, name: true, country: true, type: true } },
          _count: { select: { fixtures: true } },
        },
      }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        competitionId: row.competitionId,
        label: row.label,
        startDate: row.startDate?.toISOString() ?? null,
        endDate: row.endDate?.toISOString() ?? null,
        competition: row.competition,
        fixturesCount: row._count.fixtures,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
      total,
      page,
      pageSize,
    };
  }

  async listTeams(query: ListTeamsQuery): Promise<PaginatedResponse<TeamItem>> {
    const { page, pageSize, skip, take } = paginationMeta(query);
    const where: Prisma.TeamWhereInput = {
      ...(query.search ? { name: { contains: query.search } } : {}),
      ...(query.country ? { country: query.country } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.team.count({ where }),
      this.prisma.team.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take,
        include: {
          _count: { select: { homeFixtures: true, awayFixtures: true } },
        },
      }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        country: row.country,
        fixturesCount: row._count.homeFixtures + row._count.awayFixtures,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
      total,
      page,
      pageSize,
    };
  }

  private async buildTeamForm(
    teamId: string,
    teamName: string,
    venue: 'home' | 'away',
    before: Date,
  ): Promise<TeamFormSummary> {
    const rows = await this.prisma.fixture.findMany({
      where: {
        status: 'FINISHED',
        homeScore: { not: null },
        awayScore: { not: null },
        scheduledAt: { lt: before },
        ...(venue === 'home' ? { homeTeamId: teamId } : { awayTeamId: teamId }),
      },
      orderBy: { scheduledAt: 'desc' },
      take: FORM_WINDOW,
      include: fixtureInclude,
    });

    const matches: FormMatch[] = rows.map((row) => {
      const homeScore = row.homeScore ?? 0;
      const awayScore = row.awayScore ?? 0;
      const goalsFor = venue === 'home' ? homeScore : awayScore;
      const goalsAgainst = venue === 'home' ? awayScore : homeScore;
      const opponent = venue === 'home' ? row.awayTeam.name : row.homeTeam.name;
      return {
        fixtureId: row.id,
        scheduledAt: row.scheduledAt.toISOString(),
        opponentName: opponent,
        venue,
        homeScore,
        awayScore,
        goalsFor,
        goalsAgainst,
        result: goalsFor > goalsAgainst ? 'W' : goalsFor === goalsAgainst ? 'D' : 'L',
      };
    });

    const wins = matches.filter((match) => match.result === 'W').length;
    const draws = matches.filter((match) => match.result === 'D').length;
    const losses = matches.filter((match) => match.result === 'L').length;
    const goalsFor = matches.reduce((sum, match) => sum + match.goalsFor, 0);
    const goalsAgainst = matches.reduce((sum, match) => sum + match.goalsAgainst, 0);

    return {
      teamId,
      teamName,
      venue,
      windowSize: FORM_WINDOW,
      sampleSize: matches.length,
      wins,
      draws,
      losses,
      goalsFor,
      goalsAgainst,
      avgGoalsFor: matches.length > 0 ? goalsFor / matches.length : null,
      avgGoalsAgainst: matches.length > 0 ? goalsAgainst / matches.length : null,
      pointsPerMatch: matches.length > 0 ? (wins * 3 + draws) / matches.length : null,
      matches,
    };
  }

  async getTeam(id: string): Promise<TeamDetail> {
    const team = await this.prisma.team.findUnique({
      where: { id },
      include: {
        _count: { select: { homeFixtures: true, awayFixtures: true } },
      },
    });
    if (!team) {
      throw new NotFoundException({
        code: 'TEAM_NOT_FOUND',
        message: `No existe el equipo ${id}.`,
      });
    }
    const now = new Date();
    const [homeForm, awayForm, recent] = await Promise.all([
      this.buildTeamForm(team.id, team.name, 'home', now),
      this.buildTeamForm(team.id, team.name, 'away', now),
      this.prisma.fixture.findMany({
        where: { OR: [{ homeTeamId: id }, { awayTeamId: id }] },
        orderBy: { scheduledAt: 'desc' },
        take: 10,
        include: fixtureInclude,
      }),
    ]);
    return {
      id: team.id,
      name: team.name,
      country: team.country,
      fixturesCount: team._count.homeFixtures + team._count.awayFixtures,
      createdAt: team.createdAt.toISOString(),
      updatedAt: team.updatedAt.toISOString(),
      homeForm,
      awayForm,
      recentFixtures: recent.map(mapFixtureBrief),
    };
  }

  async listFixtures(query: ListFixturesQuery): Promise<PaginatedResponse<FixtureItem>> {
    const { page, pageSize, skip, take } = paginationMeta(query);
    const now = new Date();
    const requestedCompetitionIds = [
      ...(query.competitionId ? [query.competitionId] : []),
      ...(query.competitionIds
        ? query.competitionIds
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : []),
    ];
    const competitionWhere: Prisma.CompetitionWhereInput = {
      ...(requestedCompetitionIds.length > 0
        ? { id: { in: requestedCompetitionIds } }
        : {}),
      ...(query.country ? { country: query.country } : {}),
      ...(query.type ? { type: query.type.toUpperCase() } : {}),
    };
    const where: Prisma.FixtureWhereInput = {
      ...(Object.keys(competitionWhere).length > 0
        ? { competition: competitionWhere }
        : {}),
      ...(query.seasonId ? { seasonId: query.seasonId } : {}),
      ...(query.status ? { status: query.status.toUpperCase() } : {}),
      ...(query.teamId
        ? { OR: [{ homeTeamId: query.teamId }, { awayTeamId: query.teamId }] }
        : {}),
      ...(query.search
        ? {
            AND: [
              {
                OR: [
                  { homeTeam: { name: { contains: query.search } } },
                  { awayTeam: { name: { contains: query.search } } },
                  { competition: { name: { contains: query.search } } },
                ],
              },
            ],
          }
        : {}),
      ...(query.upcoming ? { status: 'SCHEDULED', scheduledAt: { gte: now } } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.fixture.count({ where }),
      this.prisma.fixture.findMany({
        where,
        orderBy: { scheduledAt: query.order === 'asc' ? 'asc' : 'desc' },
        skip,
        take,
        include: fixtureInclude,
      }),
    ]);

    const items = rows.map(mapFixture);
    if (items.length > 0) {
      const fixtureIds = items.map((item) => item.id);
      const [jobs, predictions] = await Promise.all([
        this.prisma.analysisJob.findMany({
          where: { fixtureId: { in: fixtureIds } },
          orderBy: { createdAt: 'desc' },
          select: { id: true, fixtureId: true, status: true },
        }),
        this.prisma.prediction.findMany({
          where: { fixtureId: { in: fixtureIds } },
          orderBy: { generatedAt: 'desc' },
          select: { id: true, fixtureId: true },
        }),
      ]);
      const latestJobByFixture = new Map<string, string>();
      for (const job of jobs) {
        if (job.fixtureId && !latestJobByFixture.has(job.fixtureId)) {
          latestJobByFixture.set(job.fixtureId, job.id);
        }
      }
      const latestPredictionByFixture = new Map<string, string>();
      for (const prediction of predictions) {
        if (!latestPredictionByFixture.has(prediction.fixtureId)) {
          latestPredictionByFixture.set(prediction.fixtureId, prediction.id);
        }
      }
      for (const item of items) {
        item.latestAnalysisJobId = latestJobByFixture.get(item.id) ?? null;
        item.latestPredictionId = latestPredictionByFixture.get(item.id) ?? null;
      }
    }

    return { items, total, page, pageSize };
  }

  async getFixture(id: string): Promise<FixtureDetail> {
    const fixture = await this.prisma.fixture.findUnique({
      where: { id },
      include: fixtureInclude,
    });
    if (!fixture) {
      throw new NotFoundException({
        code: 'FIXTURE_NOT_FOUND',
        message: `No existe el partido ${id}.`,
      });
    }

    const [homeForm, awayForm, mapping, latestPrediction, latestJob] = await Promise.all([
      this.buildTeamForm(fixture.homeTeamId, fixture.homeTeam.name, 'home', fixture.scheduledAt),
      this.buildTeamForm(fixture.awayTeamId, fixture.awayTeam.name, 'away', fixture.scheduledAt),
      this.prisma.providerMapping.findFirst({
        where: { entityType: 'fixture', internalId: fixture.id },
        include: { provider: true },
      }),
      this.prisma.prediction.findFirst({
        where: { fixtureId: fixture.id },
        orderBy: { generatedAt: 'desc' },
        select: { id: true },
      }),
      this.prisma.analysisJob.findFirst({
        where: { fixtureId: fixture.id },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      }),
    ]);

    const metadata = jsonObject(mapping?.metadata);
    const missingData: string[] = [];
    if (fixture.status === 'FINISHED' && (fixture.homeScore === null || fixture.awayScore === null)) {
      missingData.push('El partido figura como finalizado pero no tiene marcador completo.');
    }
    if (fixture.status === 'SCHEDULED') {
      missingData.push('El partido aún no tiene resultado; el análisis usa solo datos previos.');
    }
    if (homeForm.sampleSize < 5) {
      missingData.push(
        `El equipo local solo tiene ${homeForm.sampleSize} partidos previos como local en la base de datos.`,
      );
    }
    if (awayForm.sampleSize < 5) {
      missingData.push(
        `El equipo visitante solo tiene ${awayForm.sampleSize} partidos previos como visitante en la base de datos.`,
      );
    }
    missingData.push(
      'La fuente importada no incluye xG, tiros, posesión, alineaciones, lesiones, sanciones ni cuotas.',
    );

    const detail: FixtureDetail = {
      ...mapFixture(fixture),
      latestPredictionId: latestPrediction?.id ?? null,
      latestAnalysisJobId: latestJob?.id ?? null,
      homeForm,
      awayForm,
      missingData,
      source: {
        providerKey: mapping?.provider.key ?? null,
        providerName: mapping?.provider.name ?? null,
        sourceUrl:
          (typeof metadata?.sourceUrl === 'string' ? metadata.sourceUrl : null) ??
          fixture.sourceUrl,
        observedAt: typeof metadata?.observedAt === 'string' ? metadata.observedAt : null,
      },
    };
    return detail;
  }

  async getOverview(): Promise<OverviewResponse> {
    const now = new Date();
    const [
      databaseUp,
      competitions,
      seasons,
      teams,
      fixtures,
      finishedFixtures,
      scheduledFixtures,
      predictions,
      analysisJobs,
      ingestionRuns,
      latestIngestionRuns,
      upcomingFixtures,
      recentAnalysisJobs,
      providers,
    ] = await Promise.all([
      this.prisma.ping(),
      this.prisma.competition.count(),
      this.prisma.season.count(),
      this.prisma.team.count(),
      this.prisma.fixture.count(),
      this.prisma.fixture.count({ where: { status: 'FINISHED' } }),
      this.prisma.fixture.count({ where: { status: 'SCHEDULED' } }),
      this.prisma.prediction.count(),
      this.prisma.analysisJob.count(),
      this.prisma.ingestionRun.count(),
      this.prisma.ingestionRun.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      this.prisma.fixture.findMany({
        where: { status: 'SCHEDULED', scheduledAt: { gte: now } },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
        include: fixtureInclude,
      }),
      this.prisma.analysisJob.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { fixture: { include: fixtureInclude } },
      }),
      this.prisma.provider.findMany({
        orderBy: { key: 'asc' },
        select: {
          key: true,
          name: true,
          lastCheckedAt: true,
          lastCheckOk: true,
          lastCheckMessage: true,
        },
      }),
    ]);

    return {
      generatedAt: now.toISOString(),
      counts: {
        competitions,
        seasons,
        teams,
        fixtures,
        finishedFixtures,
        scheduledFixtures,
        predictions,
        analysisJobs,
        ingestionRuns,
      },
      latestIngestionRuns: latestIngestionRuns.map((run) => ({
        id: run.id,
        providerKey: run.providerKey,
        mode: run.mode === 'DRY_RUN' ? 'DRY_RUN' : 'FULL',
        status: run.status as OverviewResponse['latestIngestionRuns'][number]['status'],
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
      })),
      upcomingFixtures: upcomingFixtures.map(mapFixtureBrief),
      recentAnalysisJobs: recentAnalysisJobs.map((job) => ({
        id: job.id,
        jobType: job.jobType,
        status: job.status as OverviewResponse['recentAnalysisJobs'][number]['status'],
        contractVersion: job.contractVersion,
        fixtureId: job.fixtureId,
        predictionCutoff: job.predictionCutoff?.toISOString() ?? null,
        attemptCount: job.attemptCount,
        maxAttempts: job.maxAttempts,
        errorCode: job.errorCode,
        errorMessage: job.errorMessage,
        correlationId: job.correlationId,
        availableAt: job.availableAt?.toISOString() ?? null,
        createdAt: job.createdAt.toISOString(),
        startedAt: job.startedAt?.toISOString() ?? null,
        finishedAt: job.finishedAt?.toISOString() ?? null,
        updatedAt: job.updatedAt.toISOString(),
        predictionId: null,
        fixture: job.fixture ? mapFixtureBrief(job.fixture) : null,
      })),
      providers: providers.map((provider) => ({
        ...provider,
        lastCheckedAt: provider.lastCheckedAt?.toISOString() ?? null,
      })),
      database: databaseUp ? 'up' : 'down',
    };
  }
}
