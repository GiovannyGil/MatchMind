import type { HealthResponse } from '@matchmind/shared-types';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1'
).replace(/\/$/, '');

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: unknown[];

  constructor(
    message: string,
    options: { code?: string; status?: number; details?: unknown[] } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = options.code ?? 'API_ERROR';
    this.status = options.status ?? 0;
    this.details = options.details ?? [];
  }
}

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

function parseErrorBody(body: unknown, status: number): ApiError {
  if (typeof body === 'object' && body !== null && 'error' in body) {
    const error = (body as { error?: unknown }).error;
    if (typeof error === 'object' && error !== null) {
      const candidate = error as { code?: unknown; message?: unknown; details?: unknown };
      const message =
        typeof candidate.message === 'string'
          ? candidate.message
          : `La API respondió con estado ${status}.`;
      const details = Array.isArray(candidate.details) ? candidate.details : [];
      return new ApiError(message, {
        code: typeof candidate.code === 'string' ? candidate.code : `HTTP_${status}`,
        status,
        details,
      });
    }
  }
  return new ApiError(`La API respondió con estado ${status}.`, {
    code: `HTTP_${status}`,
    status,
  });
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
  allowStatuses?: number[];
}

export async function apiRequest<T>(
  path: string,
  query: QueryParams | undefined,
  options: RequestOptions = {},
): Promise<T> {
  const url = new URL(`${API_BASE_URL}/${path.replace(/^\/+/, '')}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: options.method ?? 'GET',
      signal: options.signal,
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      'No se pudo conectar con la API de MatchMind. Verifica que el backend esté activo en ' +
        API_BASE_URL +
        '.',
      { code: 'API_UNAVAILABLE', status: 0 },
    );
  }

  const text = await response.text();
  let body: unknown = null;
  if (text.length > 0) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }

  const allowed = options.allowStatuses ?? [];
  if (!response.ok && !allowed.includes(response.status)) {
    throw parseErrorBody(body, response.status);
  }
  return body as T;
}

export function apiGet<T>(
  path: string,
  query?: QueryParams,
  signal?: AbortSignal,
): Promise<T> {
  return apiRequest<T>(path, query, { method: 'GET', signal });
}

export function apiPost<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  return apiRequest<T>(path, undefined, { method: 'POST', body, signal });
}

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
  const body = await apiRequest<unknown>('health', undefined, {
    method: 'GET',
    signal,
    allowStatuses: [503],
  });
  if (!isHealthResponse(body)) {
    throw new ApiError('La API devolvió una respuesta de salud inesperada.', {
      code: 'BAD_HEALTH_RESPONSE',
    });
  }
  return body;
}
