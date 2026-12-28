import type { AiExplanationValidation, AnalysisResultPayload } from '@matchmind/shared-types';

function collectAllowedPercentages(result: AnalysisResultPayload): number[] {
  const values: number[] = [];
  const push = (value: unknown): void => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      values.push(value * 100);
    }
  };
  push(result.probabilities?.homeWin);
  push(result.probabilities?.draw);
  push(result.probabilities?.awayWin);
  for (const entry of result.scoreMatrix?.entries ?? []) {
    push(entry.probability);
  }
  if (result.markets) {
    for (const market of result.markets.overUnder ?? []) {
      push(market.over);
      push(market.under);
      push(market.push);
    }
    push(result.markets.btts?.yes);
    push(result.markets.btts?.no);
  }
  if (result.monteCarlo) {
    push(result.monteCarlo.probabilities?.homeWin);
    push(result.monteCarlo.probabilities?.draw);
    push(result.monteCarlo.probabilities?.awayWin);
    for (const market of result.monteCarlo.overUnder ?? []) {
      push(market.over);
      push(market.under);
      push(market.push);
    }
    push(result.monteCarlo.btts?.yes);
    push(result.monteCarlo.btts?.no);
  }
  return values;
}

/**
 * Compara los porcentajes citados por el LLM con los valores calculados.
 * No modifica el resultado estadístico; solo informa discrepancias.
 */
export function validateExplanation(
  content: string,
  result: AnalysisResultPayload,
): AiExplanationValidation {
  const allowed = collectAllowedPercentages(result);
  const warnings: string[] = [];
  const unmatched: number[] = [];
  const regex = /(-?\d+(?:[.,]\d+)?)\s*%/g;
  let checked = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    checked += 1;
    const raw = match[1] ?? '';
    const normalized = raw.replace(',', '.');
    const value = Number(normalized);
    if (!Number.isFinite(value)) {
      unmatched.push(0);
      continue;
    }
    const decimals = normalized.includes('.') ? normalized.split('.')[1]?.length ?? 0 : 0;
    const tolerance = decimals === 0 ? 0.55 : decimals === 1 ? 0.11 : 0.011;
    const matchesAny =
      value >= 0 &&
      value <= 100 &&
      allowed.some((candidate) => Math.abs(candidate - value) <= tolerance);
    if (!matchesAny) {
      unmatched.push(value);
    }
  }

  if (checked === 0) {
    warnings.push('La explicación no cita porcentajes verificables del análisis.');
  }
  for (const value of unmatched) {
    warnings.push(
      `El porcentaje ${value}% citado en la explicación no coincide con ninguna probabilidad calculada.`,
    );
  }
  if (unmatched.length > 0) {
    warnings.push(
      'La explicación contiene cifras no verificables; prevalece siempre el resultado matemático guardado.',
    );
  }

  return {
    valid: unmatched.length === 0,
    warnings,
    checkedNumbers: checked,
    unmatchedPercentages: unmatched,
  };
}
