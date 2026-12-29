export type ProviderDecision = 'APPROVED' | 'NEEDS_REVIEW' | 'REJECTED' | string;

export interface ProviderCompetitionOption {
  key: string;
  name: string;
  country: string | null;
  type: 'LEAGUE' | 'CUP' | 'INTERNATIONAL' | string | null;
  seasons: string[];
}

export interface ProviderDescriptor {
  key: string;
  name: string;
  kind: string;
  description: string;
  homepageUrl: string;
  licenseName: string;
  licenseUrl: string;
  termsUrl: string | null;
  decision: ProviderDecision;
  commercialUseAllowed: boolean | null;
  mlTrainingAllowed: boolean | null;
  redistributionAllowed: boolean | null;
  coverage: string[];
  availableCompetitions: string[];
  competitionCatalog: ProviderCompetitionOption[];
  defaultCompetitions: string[];
  seasons: string[];
  requiresCredentials: boolean;
  configured: boolean;
  fieldsAvailable: string[];
  fieldsNotAvailable: string[];
  notes: string[];
}

export interface ProviderItem extends ProviderDescriptor {
  dbRegistered: boolean;
  enabled: boolean;
  lastCheckedAt: string | null;
  lastCheckOk: boolean | null;
  lastCheckMessage: string | null;
}

export interface ProviderListResponse {
  items: ProviderItem[];
}

export interface ProviderCheckResponse {
  provider: string;
  ok: boolean;
  checkedAt: string;
  message: string;
  code?: string;
  retryable?: boolean;
  url?: string;
  status?: number;
  contentLength?: string | null;
}

export type IngestionRunStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
export type IngestionMode = 'FULL' | 'DRY_RUN';

export interface IngestionRunSummary {
  id: string;
  providerKey: string;
  mode: IngestionMode;
  status: IngestionRunStatus;
  filesProcessed: number;
  competitions: number;
  seasons: number;
  teams: number;
  matchesRead: number;
  matchesFinished: number;
  matchesScheduled: number;
  recordsInserted: number;
  recordsUpdated: number;
  recordsSkipped: number;
  recordsFailed: number;
  issuesCount: number;
  errorCode: string | null;
  errorMessage: string | null;
  durationMs: number | null;
  requestedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IngestionRunError {
  id: string;
  stage: string;
  code: string;
  message: string;
  details: unknown;
  sourceRef: string | null;
  createdAt: string;
}

export interface IngestionRunDetail extends IngestionRunSummary {
  parameters: Record<string, unknown> | null;
  summary: unknown;
  errors: IngestionRunError[];
}

export interface CreateIngestionRunRequest {
  provider: string;
  competitions?: string[];
  seasons?: string[];
  dryRun?: boolean;
}

export interface CreateIngestionRunResponse {
  runId: string;
  status: IngestionRunStatus;
  mode: IngestionMode;
}
