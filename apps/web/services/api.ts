import type { HealthResponse } from '@matchmind/shared-types';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1'
).replace(/\/$/, '');

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.status === 'ok' || candidate.status === 'degraded') &&
    typeof candidate.service === 'string' &&
    typeof candidate.version === 'string' &&
    typeof candidate.timestamp === 'string' &&
    (candidate.database === 'up' || candidate.database === 'down')
  );
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`, {
    signal,
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(`La API respondió con estado ${response.status}.`);
  }

  if (!isHealthResponse(body)) {
    throw new Error(`La API respondió con estado ${response.status}.`);
  }
  if (!response.ok && response.status !== 503) {
    throw new Error(`La API respondió con estado ${response.status}.`);
  }
  return body;
}
