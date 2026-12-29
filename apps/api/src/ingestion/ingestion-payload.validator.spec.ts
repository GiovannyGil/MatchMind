import { BadRequestException } from '@nestjs/common';
import { parseIngestionPayload } from './ingestion-payload.validator.js';

function buildValidPayload() {
  return {
    providerKey: 'openfootball',
    competitions: [
      { externalId: 'en.1', name: 'Premier League', country: 'Inglaterra', type: 'LEAGUE' },
    ],
    seasons: [
      {
        externalId: 'en.1:2025-26',
        competitionExternalId: 'en.1',
        label: '2025-26',
        startDate: '2025-08-01',
        endDate: '2026-05-31',
      },
    ],
    teams: [
      { externalId: 'Arsenal', name: 'Arsenal', country: 'England' },
      { externalId: 'Chelsea', name: 'Chelsea', country: 'England' },
    ],
    fixtures: [
      {
        externalId: 'en.1:2025-26:2025-08-10:Arsenal:Chelsea',
        competitionExternalId: 'en.1',
        seasonExternalId: 'en.1:2025-26',
        homeTeamExternalId: 'Arsenal',
        awayTeamExternalId: 'Chelsea',
        scheduledAt: '2025-08-10T15:00:00.000Z',
        status: 'FINISHED',
        homeScore: 2,
        awayScore: 1,
        round: 'Matchday 1',
        sourceUrl: 'https://example.test/en.1.json',
        observedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    rawRecords: [
      {
        externalId: 'raw_en.1_2025-26',
        entityType: 'competition_season',
        sourceUrl: 'https://example.test/en.1.json',
        contentHash: 'sha256:abc',
        format: 'json',
        storageRef: null,
        sizeBytes: 1024,
        retrievedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    issues: [],
  };
}

function expectRejected(payload: unknown, fragment: string): void {
  try {
    parseIngestionPayload(payload);
    throw new Error('Expected parseIngestionPayload to throw');
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    const response = (error as BadRequestException).getResponse() as {
      code?: string;
      details?: unknown[];
    };
    expect(response.code).toBe('INVALID_INGESTION_PAYLOAD');
    expect(JSON.stringify(response.details ?? [])).toContain(fragment);
  }
}

describe('parseIngestionPayload', () => {
  it('accepts a normalized payload', () => {
    const parsed = parseIngestionPayload(buildValidPayload());
    expect(parsed.providerKey).toBe('openfootball');
    expect(parsed.fixtures).toHaveLength(1);
    expect(parsed.fixtures[0]?.homeScore).toBe(2);
    expect(parsed.rawRecords).toHaveLength(1);
  });

  it('rejects FINISHED fixtures without scores', () => {
    const payload = buildValidPayload();
    payload.fixtures[0]!.homeScore = null as unknown as number;
    expectRejected(payload, 'requiere marcador completo');
  });

  it('rejects SCHEDULED fixtures that carry scores', () => {
    const payload = buildValidPayload();
    payload.fixtures[0]!.status = 'SCHEDULED';
    expectRejected(payload, 'no debe incluir marcador');
  });

  it('rejects a fixture that references a team missing from the payload', () => {
    const payload = buildValidPayload();
    payload.fixtures[0]!.homeTeamExternalId = 'Unknown FC';
    expectRejected(payload, 'equipo inexistente en el payload');
  });

  it('rejects the same team as home and away', () => {
    const payload = buildValidPayload();
    payload.fixtures[0]!.awayTeamExternalId = 'Arsenal';
    expectRejected(payload, 'no pueden ser el mismo equipo');
  });

  it('requires timezone-aware ISO timestamps', () => {
    const payload = buildValidPayload();
    payload.fixtures[0]!.scheduledAt = '2025-08-10 15:00:00';
    expectRejected(payload, 'debe ser una fecha ISO 8601 con zona horaria');
  });

  it('rejects non-object payloads', () => {
    expect(() => parseIngestionPayload([])).toThrow(BadRequestException);
  });

  it('rejects unknown competition types', () => {
    const payload = buildValidPayload();
    payload.competitions[0]!.type = 'FRIENDLY';
    expectRejected(payload, 'debe ser LEAGUE, CUP o INTERNATIONAL');
  });
});
