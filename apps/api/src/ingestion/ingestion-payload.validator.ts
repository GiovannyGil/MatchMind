import { BadRequestException } from '@nestjs/common';

export interface NormalizedCompetitionInput {
  externalId: string;
  name: string;
  country: string | null;
  type: string | null;
}

export interface NormalizedSeasonInput {
  externalId: string;
  competitionExternalId: string;
  label: string;
  startDate: string | null;
  endDate: string | null;
}

export interface NormalizedTeamInput {
  externalId: string;
  name: string;
  country: string | null;
}

export interface NormalizedFixtureInput {
  externalId: string;
  competitionExternalId: string;
  seasonExternalId: string;
  homeTeamExternalId: string;
  awayTeamExternalId: string;
  scheduledAt: string;
  status: 'SCHEDULED' | 'FINISHED';
  homeScore: number | null;
  awayScore: number | null;
  round: string | null;
  sourceUrl: string | null;
  observedAt: string;
}

export interface RawRecordInput {
  externalId: string;
  entityType: string;
  sourceUrl: string;
  contentHash: string;
  format: string;
  storageRef: string | null;
  sizeBytes: number | null;
  retrievedAt: string;
}

export interface IngestIssueInput {
  stage: string;
  code: string;
  message: string;
  details: Record<string, unknown>;
  sourceRef: string | null;
}

export interface IngestionPayloadInput {
  providerKey: string;
  competitions: NormalizedCompetitionInput[];
  seasons: NormalizedSeasonInput[];
  teams: NormalizedTeamInput[];
  fixtures: NormalizedFixtureInput[];
  rawRecords: RawRecordInput[];
  issues: IngestIssueInput[];
}

const ISO_WITH_TZ =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_FIXTURES = 100_000;

function fail(message: string, details: unknown[] = []): never {
  throw new BadRequestException({
    code: 'INVALID_INGESTION_PAYLOAD',
    message,
    details,
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(
  value: unknown,
  path: string,
  errors: string[],
  options: { maxLength?: number; allowEmpty?: boolean } = {},
): string {
  if (typeof value !== 'string') {
    errors.push(`${path}: debe ser texto.`);
    return '';
  }
  const trimmed = value.trim();
  if (!options.allowEmpty && trimmed.length === 0) {
    errors.push(`${path}: no puede estar vacío.`);
  }
  if (options.maxLength && value.length > options.maxLength) {
    errors.push(`${path}: excede ${options.maxLength} caracteres.`);
  }
  return value;
}

function optionalString(value: unknown, path: string, errors: string[]): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') {
    errors.push(`${path}: debe ser texto o null.`);
    return null;
  }
  return value;
}

function requireIsoDateWithTz(value: unknown, path: string, errors: string[]): string {
  if (typeof value !== 'string' || !ISO_WITH_TZ.test(value) || Number.isNaN(Date.parse(value))) {
    errors.push(`${path}: debe ser una fecha ISO 8601 con zona horaria.`);
    return new Date(0).toISOString();
  }
  return value;
}

function optionalIsoDate(value: unknown, path: string, errors: string[]): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' || !ISO_DATE.test(value) || Number.isNaN(Date.parse(value))) {
    errors.push(`${path}: debe ser una fecha ISO (YYYY-MM-DD) o null.`);
    return null;
  }
  return value;
}

function optionalScore(value: unknown, path: string, errors: string[]): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 30) {
    errors.push(`${path}: debe ser un entero entre 0 y 30 o null.`);
    return null;
  }
  return value;
}

function requireArray(value: unknown, path: string, errors: string[]): unknown[] {
  if (!Array.isArray(value)) {
    errors.push(`${path}: debe ser una lista.`);
    return [];
  }
  return value;
}

/** Valida estrictamente el contrato de importación enviado por el motor Python. */
export function parseIngestionPayload(input: unknown): IngestionPayloadInput {
  if (!isRecord(input)) fail('El payload debe ser un objeto JSON.');
  const errors: string[] = [];

  const providerKey = requireString(input.providerKey, 'providerKey', errors, { maxLength: 80 });

  const competitions: NormalizedCompetitionInput[] = requireArray(
    input.competitions,
    'competitions',
    errors,
  ).map((entry, index) => {
    const path = `competitions[${index}]`;
    if (!isRecord(entry)) {
      errors.push(`${path}: debe ser un objeto.`);
      return { externalId: '', name: '', country: null, type: null };
    }
    const competitionType = optionalString(entry.type, `${path}.type`, errors);
    if (
      competitionType !== null &&
      !['LEAGUE', 'CUP', 'INTERNATIONAL'].includes(competitionType)
    ) {
      errors.push(`${path}.type: debe ser LEAGUE, CUP o INTERNATIONAL.`);
    }
    return {
      externalId: requireString(entry.externalId, `${path}.externalId`, errors, {
        maxLength: 120,
      }),
      name: requireString(entry.name, `${path}.name`, errors, { maxLength: 200 }),
      country: optionalString(entry.country, `${path}.country`, errors),
      type: competitionType,
    };
  });

  const seasons: NormalizedSeasonInput[] = requireArray(input.seasons, 'seasons', errors).map(
    (entry, index) => {
      const path = `seasons[${index}]`;
      if (!isRecord(entry)) {
        errors.push(`${path}: debe ser un objeto.`);
        return {
          externalId: '',
          competitionExternalId: '',
          label: '',
          startDate: null,
          endDate: null,
        };
      }
      return {
        externalId: requireString(entry.externalId, `${path}.externalId`, errors, {
          maxLength: 120,
        }),
        competitionExternalId: requireString(
          entry.competitionExternalId,
          `${path}.competitionExternalId`,
          errors,
          { maxLength: 120 },
        ),
        label: requireString(entry.label, `${path}.label`, errors, { maxLength: 80 }),
        startDate: optionalIsoDate(entry.startDate, `${path}.startDate`, errors),
        endDate: optionalIsoDate(entry.endDate, `${path}.endDate`, errors),
      };
    },
  );

  const teams: NormalizedTeamInput[] = requireArray(input.teams, 'teams', errors).map(
    (entry, index) => {
      const path = `teams[${index}]`;
      if (!isRecord(entry)) {
        errors.push(`${path}: debe ser un objeto.`);
        return { externalId: '', name: '', country: null };
      }
      return {
        externalId: requireString(entry.externalId, `${path}.externalId`, errors, {
          maxLength: 160,
        }),
        name: requireString(entry.name, `${path}.name`, errors, { maxLength: 200 }),
        country: optionalString(entry.country, `${path}.country`, errors),
      };
    },
  );

  const rawFixtures = requireArray(input.fixtures, 'fixtures', errors);
  if (rawFixtures.length > MAX_FIXTURES) {
    errors.push(`fixtures: excede el máximo de ${MAX_FIXTURES} registros por importación.`);
  }
  const fixtures: NormalizedFixtureInput[] = rawFixtures.slice(0, MAX_FIXTURES).map((entry, index) => {
    const path = `fixtures[${index}]`;
    if (!isRecord(entry)) {
      errors.push(`${path}: debe ser un objeto.`);
      return {
        externalId: '',
        competitionExternalId: '',
        seasonExternalId: '',
        homeTeamExternalId: '',
        awayTeamExternalId: '',
        scheduledAt: new Date(0).toISOString(),
        status: 'SCHEDULED',
        homeScore: null,
        awayScore: null,
        round: null,
        sourceUrl: null,
        observedAt: new Date(0).toISOString(),
      };
    }
    const status = entry.status;
    if (status !== 'SCHEDULED' && status !== 'FINISHED') {
      errors.push(`${path}.status: debe ser SCHEDULED o FINISHED.`);
    }
    const homeScore = optionalScore(entry.homeScore, `${path}.homeScore`, errors);
    const awayScore = optionalScore(entry.awayScore, `${path}.awayScore`, errors);
    if (status === 'FINISHED' && (homeScore === null || awayScore === null)) {
      errors.push(`${path}: un partido FINISHED requiere marcador completo.`);
    }
    if (status === 'SCHEDULED' && (homeScore !== null || awayScore !== null)) {
      errors.push(`${path}: un partido SCHEDULED no debe incluir marcador.`);
    }
    const homeTeamExternalId = requireString(
      entry.homeTeamExternalId,
      `${path}.homeTeamExternalId`,
      errors,
      { maxLength: 160 },
    );
    const awayTeamExternalId = requireString(
      entry.awayTeamExternalId,
      `${path}.awayTeamExternalId`,
      errors,
      { maxLength: 160 },
    );
    if (homeTeamExternalId && homeTeamExternalId === awayTeamExternalId) {
      errors.push(`${path}: local y visitante no pueden ser el mismo equipo.`);
    }
    return {
      externalId: requireString(entry.externalId, `${path}.externalId`, errors, {
        maxLength: 160,
      }),
      competitionExternalId: requireString(
        entry.competitionExternalId,
        `${path}.competitionExternalId`,
        errors,
        { maxLength: 120 },
      ),
      seasonExternalId: requireString(entry.seasonExternalId, `${path}.seasonExternalId`, errors, {
        maxLength: 140,
      }),
      homeTeamExternalId,
      awayTeamExternalId,
      scheduledAt: requireIsoDateWithTz(entry.scheduledAt, `${path}.scheduledAt`, errors),
      status: status === 'FINISHED' ? 'FINISHED' : 'SCHEDULED',
      homeScore,
      awayScore,
      round: optionalString(entry.round, `${path}.round`, errors),
      sourceUrl: optionalString(entry.sourceUrl, `${path}.sourceUrl`, errors),
      observedAt: requireIsoDateWithTz(entry.observedAt, `${path}.observedAt`, errors),
    };
  });

  const rawRecords: RawRecordInput[] = requireArray(input.rawRecords, 'rawRecords', errors).map(
    (entry, index) => {
      const path = `rawRecords[${index}]`;
      if (!isRecord(entry)) {
        errors.push(`${path}: debe ser un objeto.`);
        return {
          externalId: '',
          entityType: '',
          sourceUrl: '',
          contentHash: '',
          format: 'json',
          storageRef: null,
          sizeBytes: null,
          retrievedAt: new Date(0).toISOString(),
        };
      }
      let sizeBytes: number | null = null;
      if (entry.sizeBytes !== null && entry.sizeBytes !== undefined) {
        if (
          typeof entry.sizeBytes !== 'number' ||
          !Number.isInteger(entry.sizeBytes) ||
          entry.sizeBytes < 0
        ) {
          errors.push(`${path}.sizeBytes: debe ser un entero no negativo o null.`);
        } else {
          sizeBytes = entry.sizeBytes;
        }
      }
      return {
        externalId: requireString(entry.externalId, `${path}.externalId`, errors, {
          maxLength: 160,
        }),
        entityType: requireString(entry.entityType, `${path}.entityType`, errors, {
          maxLength: 80,
        }),
        sourceUrl: requireString(entry.sourceUrl, `${path}.sourceUrl`, errors, {
          maxLength: 1000,
        }),
        contentHash: requireString(entry.contentHash, `${path}.contentHash`, errors, {
          maxLength: 128,
        }),
        format: requireString(entry.format ?? 'json', `${path}.format`, errors, {
          maxLength: 40,
        }),
        storageRef: optionalString(entry.storageRef, `${path}.storageRef`, errors),
        sizeBytes,
        retrievedAt: requireIsoDateWithTz(entry.retrievedAt, `${path}.retrievedAt`, errors),
      };
    },
  );

  const issues: IngestIssueInput[] = requireArray(input.issues, 'issues', errors).map(
    (entry, index) => {
      const path = `issues[${index}]`;
      if (!isRecord(entry)) {
        errors.push(`${path}: debe ser un objeto.`);
        return { stage: '', code: '', message: '', details: {}, sourceRef: null };
      }
      let details: Record<string, unknown> = {};
      if (isRecord(entry.details)) {
        details = entry.details;
      } else if (entry.details !== undefined && entry.details !== null) {
        errors.push(`${path}.details: debe ser un objeto.`);
      }
      return {
        stage: requireString(entry.stage, `${path}.stage`, errors, { maxLength: 60 }),
        code: requireString(entry.code, `${path}.code`, errors, { maxLength: 80 }),
        message: requireString(entry.message, `${path}.message`, errors, { maxLength: 2000 }),
        details,
        sourceRef: optionalString(entry.sourceRef, `${path}.sourceRef`, errors),
      };
    },
  );

  if (errors.length > 0) {
    fail(`El payload de importación no cumple el contrato (${errors.length} errores).`, errors.slice(0, 50));
  }

  // Referencias internas mínimas: cada partido debe apuntar a entidades incluidas en el payload.
  const competitionIds = new Set(competitions.map((item) => item.externalId));
  const seasonIds = new Set(seasons.map((item) => item.externalId));
  const teamIds = new Set(teams.map((item) => item.externalId));
  const referenceErrors: string[] = [];
  for (const season of seasons) {
    if (!competitionIds.has(season.competitionExternalId)) {
      referenceErrors.push(
        `seasons[${season.externalId}]: competición inexistente ${season.competitionExternalId}.`,
      );
    }
  }
  for (const fixture of fixtures) {
    if (!competitionIds.has(fixture.competitionExternalId)) {
      referenceErrors.push(
        `fixtures[${fixture.externalId}]: competición inexistente ${fixture.competitionExternalId}.`,
      );
    }
    if (!seasonIds.has(fixture.seasonExternalId)) {
      referenceErrors.push(
        `fixtures[${fixture.externalId}]: temporada inexistente ${fixture.seasonExternalId}.`,
      );
    }
    if (!teamIds.has(fixture.homeTeamExternalId) || !teamIds.has(fixture.awayTeamExternalId)) {
      referenceErrors.push(
        `fixtures[${fixture.externalId}]: equipo inexistente en el payload.`,
      );
    }
  }
  if (referenceErrors.length > 0) {
    fail(
      `El payload contiene referencias inconsistentes (${referenceErrors.length} errores).`,
      referenceErrors.slice(0, 50),
    );
  }

  return { providerKey, competitions, seasons, teams, fixtures, rawRecords, issues };
}
