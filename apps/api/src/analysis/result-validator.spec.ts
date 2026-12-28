import { BadRequestException } from '@nestjs/common';
import { assertValidAnalysisResult, validateAnalysisResult } from './result-validator.js';

function buildValidResult() {
  return {
    contractVersion: '1.0',
    jobId: 'job_test_1',
    status: 'SUCCEEDED',
    modelVersion: 'poisson-baseline-1',
    generatedAt: '2026-01-01T00:00:00.000Z',
    cutoffAt: '2025-12-31T23:00:00.000Z',
    dataQuality: { level: 'HIGH', missingFields: ['xg'], warnings: [] },
    probabilities: { homeWin: 0.5, draw: 0.25, awayWin: 0.25 },
    expectedGoals: { home: 1.2, away: 0.8, total: 2 },
    scoreMatrix: {
      maxGoals: 10,
      normalization: 'truncated',
      entries: [
        { home: 2, away: 0, probability: 0.5 },
        { home: 1, away: 1, probability: 0.25 },
        { home: 0, away: 2, probability: 0.25 },
      ],
      truncatedProbability: 0,
    },
    markets: {
      overUnder: [
        { line: 2.5, over: 0, under: 1, push: 0 },
        { line: 3.5, over: 0, under: 1, push: 0 },
      ],
      btts: { yes: 0.25, no: 0.75 },
    },
    monteCarlo: {
      simulations: 5000,
      seed: 42,
      probabilities: { homeWin: 0.5, draw: 0.25, awayWin: 0.25 },
      overUnder: [{ line: 2.5, over: 0, under: 1, push: 0 }],
      btts: { yes: 0.25, no: 0.75 },
      scoreline: null,
    },
    features: {},
    sources: [],
    limitations: [],
    metadata: {},
  };
}

describe('validateAnalysisResult', () => {
  it('accepts a coherent result when the job id matches', () => {
    const validation = validateAnalysisResult(buildValidResult(), 'job_test_1');
    expect(validation.ok).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(validation.result?.jobId).toBe('job_test_1');
  });

  it('rejects results whose job id differs from the claimed job', () => {
    const validation = validateAnalysisResult(buildValidResult(), 'job_other');
    expect(validation.ok).toBe(false);
    expect(validation.errors.join(' ')).toContain('jobId no coincide');
  });

  it('rejects 1X2 probabilities that are not coherent with the score matrix', () => {
    const tampered = buildValidResult();
    tampered.probabilities = { homeWin: 0.6, draw: 0.2, awayWin: 0.2 };
    const validation = validateAnalysisResult(tampered, 'job_test_1');
    expect(validation.ok).toBe(false);
    expect(validation.errors).toContain(
      'probabilities 1X2 no es coherente con la matriz de marcadores.',
    );
  });

  it('rejects over/under markets that disagree with the matrix', () => {
    const tampered = buildValidResult();
    tampered.markets.overUnder[1] = { line: 3.5, over: 0.4, under: 0.6, push: 0 };
    const validation = validateAnalysisResult(tampered, 'job_test_1');
    expect(validation.ok).toBe(false);
    expect(validation.errors).toContain(
      'Mercado over/under 3.5 no es coherente con la matriz.',
    );
  });

  it('rejects a matrix that does not sum to 1', () => {
    const tampered = buildValidResult();
    tampered.scoreMatrix.entries[0]!.probability = 0.4;
    const validation = validateAnalysisResult(tampered, 'job_test_1');
    expect(validation.ok).toBe(false);
    expect(validation.errors.join(' ')).toContain('scoreMatrix debe sumar 1');
  });

  it('throws a structured BadRequestException from assertValidAnalysisResult', () => {
    expect(() => assertValidAnalysisResult({ status: 'FAILED' }, 'job_test_1')).toThrow(
      BadRequestException,
    );
  });
});
