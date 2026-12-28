import { BadRequestException } from '@nestjs/common';
import type { AnalysisResultPayload, DerivedMarkets, ScoreMatrix } from '@matchmind/shared-types';

const TOLERANCE = 1e-5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function inUnitRange(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0 && value <= 1;
}

function close(a: number, b: number, tolerance = TOLERANCE): boolean {
  return Math.abs(a - b) <= tolerance;
}

export function recomputeFromMatrix(matrix: ScoreMatrix): {
  homeWin: number;
  draw: number;
  awayWin: number;
  overUnder: Map<string, { over: number; under: number; push: number }>;
  bttsYes: number;
  bttsNo: number;
} {
  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;
  let bttsYes = 0;
  let bttsNo = 0;
  const lines = [1.5, 2.5, 3.5];
  const overUnder = new Map<string, { over: number; under: number; push: number }>();
  for (const line of lines) {
    overUnder.set(String(line), { over: 0, under: 0, push: 0 });
  }

  for (const entry of matrix.entries) {
    const p = entry.probability;
    if (entry.home > entry.away) homeWin += p;
    else if (entry.home === entry.away) draw += p;
    else awayWin += p;

    if (entry.home >= 1 && entry.away >= 1) bttsYes += p;
    else bttsNo += p;

    const total = entry.home + entry.away;
    for (const line of lines) {
      const bucket = overUnder.get(String(line));
      if (!bucket) continue;
      if (total > line) bucket.over += p;
      else if (total < line) bucket.under += p;
      else bucket.push += p;
    }
  }
  return { homeWin, draw, awayWin, overUnder, bttsYes, bttsNo };
}

/** Validación determinista e independiente del LLM de un resultado estadístico. */
export function validateAnalysisResult(
  raw: unknown,
  expectedJobId?: string,
): { ok: boolean; errors: string[]; result: AnalysisResultPayload | null } {
  const errors: string[] = [];
  if (!isRecord(raw)) {
    return { ok: false, errors: ['El resultado debe ser un objeto JSON.'], result: null };
  }
  if (raw.contractVersion !== '1.0') {
    errors.push('contractVersion debe ser "1.0".');
  }
  if (typeof raw.jobId !== 'string' || raw.jobId.length === 0) {
    errors.push('jobId es obligatorio.');
  } else if (expectedJobId && raw.jobId !== expectedJobId) {
    errors.push(`jobId no coincide con el trabajo (${raw.jobId} != ${expectedJobId}).`);
  }
  if (raw.status !== 'SUCCEEDED') {
    errors.push('status debe ser SUCCEEDED.');
  }
  if (typeof raw.modelVersion !== 'string' || raw.modelVersion.length === 0) {
    errors.push('modelVersion es obligatorio.');
  }
  if (typeof raw.generatedAt !== 'string' || Number.isNaN(Date.parse(raw.generatedAt))) {
    errors.push('generatedAt debe ser una fecha ISO válida.');
  }

  const dataQuality = raw.dataQuality;
  if (!isRecord(dataQuality) || !['HIGH', 'MEDIUM', 'LOW'].includes(String(dataQuality.level))) {
    errors.push('dataQuality.level debe ser HIGH, MEDIUM o LOW.');
  }

  const probabilities = raw.probabilities;
  let oneXtwoValid = true;
  if (!isRecord(probabilities)) {
    errors.push('probabilities es obligatorio.');
    oneXtwoValid = false;
  } else {
    for (const key of ['homeWin', 'draw', 'awayWin'] as const) {
      if (!inUnitRange(probabilities[key])) {
        errors.push(`probabilities.${key} debe estar en [0, 1].`);
        oneXtwoValid = false;
      }
    }
    if (oneXtwoValid) {
      const sum =
        (probabilities.homeWin as number) +
        (probabilities.draw as number) +
        (probabilities.awayWin as number);
      if (!close(sum, 1)) {
        errors.push(`probabilities 1X2 debe sumar 1 (suma ${sum.toFixed(6)}).`);
        oneXtwoValid = false;
      }
    }
  }

  const matrix = raw.scoreMatrix as ScoreMatrix | null | undefined;
  let matrixValid = false;
  let recomputed: ReturnType<typeof recomputeFromMatrix> | null = null;
  if (matrix && typeof matrix === 'object') {
    if (!isRecord(matrix) || !Array.isArray(matrix.entries) || matrix.entries.length === 0) {
      errors.push('scoreMatrix.entries debe ser una lista no vacía.');
    } else {
      let sum = 0;
      let entryErrors = 0;
      for (const entry of matrix.entries) {
        if (!isRecord(entry)) {
          entryErrors += 1;
          continue;
        }
        if (
          !Number.isInteger(entry.home) ||
          !Number.isInteger(entry.away) ||
          !isFiniteNumber(entry.probability) ||
          entry.probability < 0
        ) {
          entryErrors += 1;
          continue;
        }
        sum += entry.probability;
      }
      if (entryErrors > 0) {
        errors.push(`scoreMatrix contiene ${entryErrors} marcadores inválidos.`);
      }
      if (!close(sum, 1)) {
        errors.push(`scoreMatrix debe sumar 1 (suma ${sum.toFixed(6)}).`);
      } else if (entryErrors === 0 && typeof matrix.maxGoals === 'number') {
        matrixValid = true;
        recomputed = recomputeFromMatrix(matrix);
      }
    }
  } else {
    errors.push('scoreMatrix es obligatorio en el resultado del modelo.');
  }

  const markets = raw.markets as DerivedMarkets | null | undefined;
  if (markets && typeof markets === 'object' && isRecord(markets)) {
    if (Array.isArray(markets.overUnder)) {
      for (const market of markets.overUnder) {
        if (!isRecord(market)) {
          errors.push('markets.overUnder contiene un mercado inválido.');
          continue;
        }
        const line = Number(market.line);
        const over = market.over;
        const under = market.under;
        const push = market.push;
        if (!inUnitRange(over) || !inUnitRange(under) || !inUnitRange(push)) {
          errors.push(`Mercado over/under ${String(line)} fuera de rango.`);
          continue;
        }
        if (!close(over + under + push, 1)) {
          errors.push(`Mercado over/under ${String(line)} no suma 1.`);
        }
        if (matrixValid && recomputed) {
          const expected = recomputed.overUnder.get(String(line));
          if (!expected) {
            errors.push(`Mercado over/under ${String(line)} no es verificable desde la matriz.`);
            } else if (
            !close(expected.over, over) ||
            !close(expected.under, under) ||
            !close(expected.push, push)
          ) {
            errors.push(`Mercado over/under ${String(line)} no es coherente con la matriz.`);
            }
        }
      }
    } else {
      errors.push('markets.overUnder debe ser una lista.');
    }
    if (!isRecord(markets.btts) || !inUnitRange(markets.btts.yes) || !inUnitRange(markets.btts.no)) {
      errors.push('markets.btts debe incluir yes/no en [0, 1].');
    } else if (!close(markets.btts.yes + markets.btts.no, 1)) {
      errors.push('markets.btts debe sumar 1.');
    } else if (matrixValid && recomputed) {
      if (
        !close(recomputed.bttsYes, markets.btts.yes) ||
        !close(recomputed.bttsNo, markets.btts.no)
      ) {
        errors.push('markets.btts no es coherente con la matriz de marcadores.');
        }
    }
  } else {
    errors.push('markets es obligatorio.');
  }

  if (matrixValid && recomputed && oneXtwoValid && isRecord(probabilities)) {
    if (
      !close(recomputed.homeWin, probabilities.homeWin as number) ||
      !close(recomputed.draw, probabilities.draw as number) ||
      !close(recomputed.awayWin, probabilities.awayWin as number)
    ) {
      errors.push('probabilities 1X2 no es coherente con la matriz de marcadores.');
    }
  }

  const expectedGoals = raw.expectedGoals;
  if (expectedGoals !== null && expectedGoals !== undefined) {
    if (
      !isRecord(expectedGoals) ||
      !isFiniteNumber(expectedGoals.home) ||
      !isFiniteNumber(expectedGoals.away) ||
      !isFiniteNumber(expectedGoals.total) ||
      expectedGoals.home < 0 ||
      expectedGoals.away < 0 ||
      !close(expectedGoals.home + expectedGoals.away, expectedGoals.total, 1e-4)
    ) {
      errors.push('expectedGoals debe contener home/away/total coherentes y no negativos.');
    }
  }

  const monteCarlo = raw.monteCarlo;
  if (monteCarlo !== null && monteCarlo !== undefined) {
    if (!isRecord(monteCarlo)) {
      errors.push('monteCarlo debe ser un objeto.');
    } else {
      if (!Number.isInteger(monteCarlo.simulations) || (monteCarlo.simulations as number) < 1) {
        errors.push('monteCarlo.simulations debe ser un entero positivo.');
      }
      if (!Number.isInteger(monteCarlo.seed)) {
        errors.push('monteCarlo.seed debe ser un entero.');
      }
      const mcProbs = monteCarlo.probabilities;
      if (!isRecord(mcProbs)) {
        errors.push('monteCarlo.probabilities es obligatorio.');
      } else {
        const values = [mcProbs.homeWin, mcProbs.draw, mcProbs.awayWin];
        if (!values.every(inUnitRange)) {
          errors.push('monteCarlo.probabilities fuera de [0, 1].');
        } else if (
          !close((values[0] as number) + (values[1] as number) + (values[2] as number), 1)
        ) {
          errors.push('monteCarlo.probabilities 1X2 debe sumar 1.');
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    result: errors.length === 0 ? (raw as unknown as AnalysisResultPayload) : null,
  };
}

export function assertValidAnalysisResult(raw: unknown, expectedJobId?: string): AnalysisResultPayload {
  const validation = validateAnalysisResult(raw, expectedJobId);
  if (!validation.ok || !validation.result) {
    throw new BadRequestException({
      code: 'INVALID_ANALYSIS_RESULT',
      message: `El resultado del análisis no superó la validación determinista (${validation.errors.length} errores).`,
      details: validation.errors.slice(0, 50),
    });
  }
  return validation.result;
}
