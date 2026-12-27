export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

export const API_ROUTES = {
  health: `${API_PREFIX}/health`,
} as const;

export type ServiceStatus = 'ok' | 'degraded';
export type DependencyStatus = 'up' | 'down';

export interface HealthResponse {
  status: ServiceStatus;
  service: string;
  version: string;
  timestamp: string;
  database: DependencyStatus;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details: unknown[];
    correlationId: string;
  };
}
