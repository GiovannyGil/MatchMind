'use client';

import { useQuery } from '@tanstack/react-query';
import type {
  AiStatusResponse,
  AnalysisJobDetail,
  AnalysisJobSummary,
  CompetitionItem,
  EvaluationRunItem,
  FixtureDetail,
  FixtureItem,
  IngestionRunDetail,
  IngestionRunSummary,
  ModelVersionItem,
  OverviewResponse,
  PaginatedResponse,
  PredictionDetail,
  PredictionSummary,
  ProviderListResponse,
  SeasonItem,
  TeamDetail,
  TeamItem,
} from '@matchmind/shared-types';
import { apiGet, type QueryParams } from '@/services/api';

const ACTIVE_STATUSES = new Set(['PENDING', 'RUNNING', 'RETRY_WAIT']);

export const queryKeys = {
  overview: ['overview'] as const,
  aiStatus: ['ai-status'] as const,
  providers: ['providers'] as const,
  ingestionRuns: (params: QueryParams) => ['ingestion-runs', params] as const,
  ingestionRun: (id: string) => ['ingestion-run', id] as const,
  competitions: (params: QueryParams) => ['competitions', params] as const,
  seasons: (params: QueryParams) => ['seasons', params] as const,
  teams: (params: QueryParams) => ['teams', params] as const,
  team: (id: string) => ['team', id] as const,
  fixtures: (params: QueryParams) => ['fixtures', params] as const,
  fixture: (id: string) => ['fixture', id] as const,
  analysisJobs: (params: QueryParams) => ['analysis-jobs', params] as const,
  analysisJob: (id: string) => ['analysis-job', id] as const,
  predictions: (params: QueryParams) => ['predictions', params] as const,
  prediction: (id: string) => ['prediction', id] as const,
  modelVersions: ['model-versions'] as const,
  evaluations: (params: QueryParams) => ['evaluations', params] as const,
};

export function useOverview() {
  return useQuery({
    queryKey: queryKeys.overview,
    queryFn: ({ signal }) => apiGet<OverviewResponse>('system/overview', undefined, signal),
    refetchInterval: 10_000,
  });
}

export function useAiStatus() {
  return useQuery({
    queryKey: queryKeys.aiStatus,
    queryFn: ({ signal }) => apiGet<AiStatusResponse>('system/ai/status', undefined, signal),
    staleTime: 5_000,
  });
}

export function useProviders() {
  return useQuery({
    queryKey: queryKeys.providers,
    queryFn: ({ signal }) => apiGet<ProviderListResponse>('providers', undefined, signal),
  });
}

export function useIngestionRuns(params: QueryParams) {
  return useQuery({
    queryKey: queryKeys.ingestionRuns(params),
    queryFn: ({ signal }) =>
      apiGet<PaginatedResponse<IngestionRunSummary>>('ingestion/runs', params, signal),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      return data.items.some((run) => ACTIVE_STATUSES.has(run.status)) ? 2000 : false;
    },
  });
}

export function useIngestionRun(id: string | null) {
  return useQuery({
    queryKey: queryKeys.ingestionRun(id ?? 'none'),
    enabled: Boolean(id),
    queryFn: ({ signal }) => apiGet<IngestionRunDetail>(`ingestion/runs/${id}`, undefined, signal),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && ACTIVE_STATUSES.has(status) ? 1500 : false;
    },
  });
}

export function useCompetitions(params: QueryParams) {
  return useQuery({
    queryKey: queryKeys.competitions(params),
    queryFn: ({ signal }) =>
      apiGet<PaginatedResponse<CompetitionItem>>('competitions', params, signal),
  });
}

export function useSeasons(params: QueryParams) {
  return useQuery({
    queryKey: queryKeys.seasons(params),
    queryFn: ({ signal }) => apiGet<PaginatedResponse<SeasonItem>>('seasons', params, signal),
  });
}

export function useTeams(params: QueryParams) {
  return useQuery({
    queryKey: queryKeys.teams(params),
    queryFn: ({ signal }) => apiGet<PaginatedResponse<TeamItem>>('teams', params, signal),
  });
}

export function useTeam(id: string | null) {
  return useQuery({
    queryKey: queryKeys.team(id ?? 'none'),
    enabled: Boolean(id),
    queryFn: ({ signal }) => apiGet<TeamDetail>(`teams/${id}`, undefined, signal),
  });
}

export function useFixtures(params: QueryParams) {
  return useQuery({
    queryKey: queryKeys.fixtures(params),
    queryFn: ({ signal }) => apiGet<PaginatedResponse<FixtureItem>>('fixtures', params, signal),
  });
}

export function useFixture(id: string | null) {
  return useQuery({
    queryKey: queryKeys.fixture(id ?? 'none'),
    enabled: Boolean(id),
    queryFn: ({ signal }) => apiGet<FixtureDetail>(`fixtures/${id}`, undefined, signal),
  });
}

export function useAnalysisJobs(params: QueryParams) {
  return useQuery({
    queryKey: queryKeys.analysisJobs(params),
    queryFn: ({ signal }) =>
      apiGet<PaginatedResponse<AnalysisJobSummary>>('analysis-jobs', params, signal),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      return data.items.some((job) => ACTIVE_STATUSES.has(job.status)) ? 2000 : false;
    },
  });
}

export function useAnalysisJob(id: string | null) {
  return useQuery({
    queryKey: queryKeys.analysisJob(id ?? 'none'),
    enabled: Boolean(id),
    queryFn: ({ signal }) => apiGet<AnalysisJobDetail>(`analysis-jobs/${id}`, undefined, signal),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && ACTIVE_STATUSES.has(status) ? 1500 : false;
    },
  });
}

export function usePredictions(params: QueryParams) {
  return useQuery({
    queryKey: queryKeys.predictions(params),
    queryFn: ({ signal }) =>
      apiGet<PaginatedResponse<PredictionSummary>>('predictions', params, signal),
  });
}

export function usePrediction(id: string | null) {
  return useQuery({
    queryKey: queryKeys.prediction(id ?? 'none'),
    enabled: Boolean(id),
    queryFn: ({ signal }) => apiGet<PredictionDetail>(`predictions/${id}`, undefined, signal),
  });
}

export function useModelVersions() {
  return useQuery({
    queryKey: queryKeys.modelVersions,
    queryFn: ({ signal }) =>
      apiGet<{ items: ModelVersionItem[] }>('model-versions', undefined, signal),
  });
}

export function useEvaluations(params: QueryParams) {
  return useQuery({
    queryKey: queryKeys.evaluations(params),
    queryFn: ({ signal }) =>
      apiGet<PaginatedResponse<EvaluationRunItem>>('evaluations', params, signal),
  });
}
