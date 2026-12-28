import type { FixtureBrief } from './entities.js';
import type { IngestionRunSummary } from './ingestion.js';

export type AnalysisJobStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'RETRY_WAIT'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED';

export interface DataQuality {
  level: 'HIGH' | 'MEDIUM' | 'LOW';
  missingFields: string[];
  warnings: string[];
}

export interface ProbabilityDistribution {
  homeWin: number;
  draw: number;
  awayWin: number;
}

export interface ExpectedGoals {
  home: number;
  away: number;
  total: number;
}

export interface ScoreMatrixEntry {
  home: number;
  away: number;
  probability: number;
}

export interface ScoreMatrix {
  maxGoals: number;
  normalization: string;
  entries: ScoreMatrixEntry[];
}

export interface OverUnderMarket {
  line: number;
  over: number;
  under: number;
  push: number;
}

export interface DerivedMarkets {
  overUnder: OverUnderMarket[];
  btts: {
    yes: number;
    no: number;
  };
}

export interface MonteCarloSummary {
  simulations: number;
  seed: number;
  probabilities: ProbabilityDistribution;
  overUnder: OverUnderMarket[];
  btts: {
    yes: number;
    no: number;
  };
}

export interface AnalysisSource {
  providerKey: string;
  name: string;
  url: string | null;
  license: string | null;
  retrievedAt: string | null;
}

export interface AiExplanationValidation {
  valid: boolean;
  warnings: string[];
  checkedNumbers: number;
  unmatchedPercentages: number[];
}

export interface AiExplanationResponse {
  id: string;
  analysisJobId: string;
  predictionId: string | null;
  model: string;
  promptVersion: string;
  content: string;
  sources: AnalysisSource[];
  validation: AiExplanationValidation;
  durationMs: number | null;
  createdAt: string;
}

export interface AnalysisFeatures {
  windowSize: number;
  recencyDecay: number;
  priorMatches: number;
  maxGoals: number;
  historyMatches: number;
  homeTeamMatches: number;
  awayTeamMatches: number;
  homeWindowMatches: number;
  awayWindowMatches: number;
  leagueHomeGoalsPerMatch: number | null;
  leagueAwayGoalsPerMatch: number | null;
  homeAttackRate: number | null;
  homeDefenseRate: number | null;
  awayAttackRate: number | null;
  awayDefenseRate: number | null;
  lambdaHome: number;
  lambdaAway: number;
  homeRecentPointsPerMatch: number | null;
  awayRecentPointsPerMatch: number | null;
  [key: string]: unknown;
}

export interface AnalysisResultPayload {
  contractVersion: string;
  jobId: string;
  status: AnalysisJobStatus;
  modelVersion: string;
  generatedAt: string;
  cutoffAt: string | null;
  dataQuality: DataQuality;
  probabilities: ProbabilityDistribution;
  expectedGoals: ExpectedGoals | null;
  scoreMatrix: ScoreMatrix | null;
  markets: DerivedMarkets | null;
  monteCarlo: MonteCarloSummary | null;
  features: Partial<AnalysisFeatures>;
  sources: AnalysisSource[];
  limitations: string[];
  metadata: Record<string, string>;
}

export interface CreateAnalysisJobRequest {
  fixtureId: string;
  predictionCutoff?: string;
  options?: {
    windowSize?: number;
    simulations?: number;
    seed?: number;
    maxGoals?: number;
    priorMatches?: number;
    recencyDecay?: number;
  };
}

export interface AnalysisJobSummary {
  id: string;
  jobType: string;
  status: AnalysisJobStatus;
  contractVersion: string;
  fixtureId: string | null;
  predictionCutoff: string | null;
  attemptCount: number;
  maxAttempts: number;
  errorCode: string | null;
  errorMessage: string | null;
  correlationId: string | null;
  availableAt: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  updatedAt: string;
  predictionId: string | null;
  fixture: FixtureBrief | null;
}

export interface AnalysisJobDetail extends AnalysisJobSummary {
  options: Record<string, unknown> | null;
  resultPayload: AnalysisResultPayload | null;
  explanations: AiExplanationResponse[];
}

export interface ModelVersionRef {
  id: string;
  name: string;
  version: string;
  label: string;
  description: string | null;
  algorithm: string | null;
  trainedAt: string | null;
}

export interface PredictionSummary {
  id: string;
  fixtureId: string;
  analysisJobId: string | null;
  predictionCutoff: string;
  generatedAt: string;
  probabilities: ProbabilityDistribution;
  featureSetVersion: string | null;
  dataQuality: DataQuality | null;
  model: ModelVersionRef;
  fixture: FixtureBrief | null;
}

export interface PredictionDetail extends PredictionSummary {
  result: AnalysisResultPayload | null;
  assumptions: unknown;
  explanations: AiExplanationResponse[];
}

export interface ModelVersionItem extends ModelVersionRef {
  parameters: unknown;
  datasetRef: string | null;
  predictionsCount: number;
  createdAt: string;
}

export interface EvaluationMetrics {
  sampleSize: number;
  brierScore: number;
  logLoss: number;
  accuracy: number;
  baselineBrierScore: number;
  baselineLogLoss: number;
  baselineAccuracy: number;
  calibration: Array<{
    bucket: string;
    count: number;
    predicted: number;
    observed: number;
  }>;
}

export interface EvaluationSegment {
  label: string;
  sampleSize: number;
  brierScore: number;
  logLoss: number;
  accuracy: number;
}

export interface EvaluationRunItem {
  id: string;
  name: string;
  competitionKey: string | null;
  modelName: string;
  modelVersion: string;
  modelType: string;
  parameters: Record<string, unknown> | null;
  metrics: EvaluationMetrics | Record<string, unknown>;
  segments: EvaluationSegment[] | Record<string, unknown> | null;
  sampleSize: number;
  datasetRef: string | null;
  periodFrom: string | null;
  periodTo: string | null;
  createdAt: string;
}

export interface OverviewResponse {
  generatedAt: string;
  counts: import('./entities.js').OverviewCounts;
  latestIngestionRuns: IngestionRunSummary[];
  upcomingFixtures: FixtureBrief[];
  recentAnalysisJobs: AnalysisJobSummary[];
  providers: Array<{
    key: string;
    name: string;
    lastCheckedAt: string | null;
    lastCheckOk: boolean | null;
    lastCheckMessage: string | null;
  }>;
  database: 'up' | 'down';
}
