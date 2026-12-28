import type { AnalysisResultPayload } from '@matchmind/shared-types';
import { validateExplanation } from './explanation-validator.js';

function buildResult(): AnalysisResultPayload {
  return {
    contractVersion: '1.0',
    jobId: 'job_test',
    status: 'SUCCEEDED',
    modelVersion: 'poisson-baseline-1',
    generatedAt: '2026-01-01T00:00:00.000Z',
    cutoffAt: '2026-01-01T00:00:00.000Z',
    dataQuality: { level: 'HIGH', missingFields: [], warnings: [] },
    probabilities: { homeWin: 0.5, draw: 0.25, awayWin: 0.25 },
    expectedGoals: { home: 1.4, away: 0.9, total: 2.3 },
    scoreMatrix: {
      maxGoals: 1,
      normalization: 'none',
      entries: [
        { home: 1, away: 0, probability: 0.5 },
        { home: 0, away: 0, probability: 0.125 },
        { home: 0, away: 1, probability: 0.25 },
        { home: 1, away: 1, probability: 0.125 },
      ],
      truncatedProbability: 0,
    },
    markets: {
      overUnder: [{ line: 2.5, over: 0.25, under: 0.75, push: 0 }],
      btts: { yes: 0.125, no: 0.875 },
    },
    monteCarlo: {
      simulations: 1000,
      seed: 42,
      probabilities: { homeWin: 0.5, draw: 0.25, awayWin: 0.25 },
      overUnder: [{ line: 2.5, over: 0.25, under: 0.75, push: 0 }],
      btts: { yes: 0.125, no: 0.875 },
      scoreline: null,
    },
    features: {},
    sources: [],
    limitations: [],
    metadata: {},
  } as unknown as AnalysisResultPayload;
}

describe('validateExplanation', () => {
  it('accepts cited 1X2 percentages that match the stored result', () => {
    const validation = validateExplanation('Local 50%, empate 25,0 % y visitante 25%.', buildResult());
    expect(validation.valid).toBe(true);
    expect(validation.checkedNumbers).toBe(3);
    expect(validation.warnings).toEqual([]);
  });

  it('accepts percentages coming from the score matrix and derived markets', () => {
    const validation = validateExplanation(
      'El marcador 1-0 tiene 50% y el 1-1 un 12,5%. Más de 2,5 goles: 25,0 %.',
      buildResult(),
    );
    expect(validation.valid).toBe(true);
    expect(validation.unmatchedPercentages).toEqual([]);
  });

  it('flags percentages that are not in the result', () => {
    const validation = validateExplanation('La IA inventó un 73% de victoria local.', buildResult());
    expect(validation.valid).toBe(false);
    expect(validation.unmatchedPercentages).toEqual([73]);
    expect(validation.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it('warns when no percentage is cited at all', () => {
    const validation = validateExplanation('El modelo estima una ligera ventaja local.', buildResult());
    expect(validation.valid).toBe(true);
    expect(validation.checkedNumbers).toBe(0);
    expect(validation.warnings).toHaveLength(1);
  });

  it('never mutates the statistical result used as reference', () => {
    const result = buildResult();
    const snapshot = JSON.stringify(result);
    validateExplanation('Local 50%, visitante 25%.', result);
    expect(JSON.stringify(result)).toBe(snapshot);
  });
});
