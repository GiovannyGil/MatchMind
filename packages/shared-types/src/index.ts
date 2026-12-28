export * from './ai.js';
export * from './analysis.js';
export * from './common.js';
export * from './entities.js';
export * from './ingestion.js';

export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

export const API_ROUTES = {
  health: `${API_PREFIX}/health`,
  aiStatus: `${API_PREFIX}/system/ai/status`,
  aiModels: `${API_PREFIX}/ai/models`,
  aiChat: `${API_PREFIX}/ai/chat`,
  aiExplanation: (analysisId: string) => `${API_PREFIX}/ai/analyses/${analysisId}/explanation`,
  overview: `${API_PREFIX}/system/overview`,
  providers: `${API_PREFIX}/providers`,
  ingestionRuns: `${API_PREFIX}/ingestion/runs`,
  competitions: `${API_PREFIX}/competitions`,
  seasons: `${API_PREFIX}/seasons`,
  teams: `${API_PREFIX}/teams`,
  fixtures: `${API_PREFIX}/fixtures`,
  analysisJobs: `${API_PREFIX}/analysis-jobs`,
  predictions: `${API_PREFIX}/predictions`,
  modelVersions: `${API_PREFIX}/model-versions`,
  evaluations: `${API_PREFIX}/evaluations`,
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
