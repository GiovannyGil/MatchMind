export type CompetitionType = 'LEAGUE' | 'CUP' | 'INTERNATIONAL' | string;

export interface CompetitionRef {
  id: string;
  name: string;
  country: string | null;
  type: CompetitionType | null;
}

export interface SeasonRef {
  id: string;
  label: string;
  competitionId: string;
}

export interface TeamRef {
  id: string;
  name: string;
  country: string | null;
}

export interface CompetitionItem extends CompetitionRef {
  seasonsCount?: number;
  fixturesCount?: number;
  externalIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SeasonItem extends SeasonRef {
  startDate: string | null;
  endDate: string | null;
  competition: CompetitionRef | null;
  fixturesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TeamItem extends TeamRef {
  createdAt: string;
  updatedAt: string;
  fixturesCount?: number;
}

export interface FixtureBrief {
  id: string;
  scheduledAt: string;
  status: string;
  homeScore: number | null;
  awayScore: number | null;
  homeTeam: TeamRef;
  awayTeam: TeamRef;
  competition: CompetitionRef;
  season: SeasonRef;
}

export interface FixtureItem extends FixtureBrief {
  competitionId: string;
  seasonId: string;
  homeTeamId: string;
  awayTeamId: string;
  round: string | null;
  sourceUrl: string | null;
  createdAt: string;
  updatedAt: string;
  latestPredictionId?: string | null;
  latestAnalysisJobId?: string | null;
}

export interface FormMatch {
  fixtureId: string;
  scheduledAt: string;
  opponentName: string;
  venue: 'home' | 'away';
  homeScore: number;
  awayScore: number;
  goalsFor: number;
  goalsAgainst: number;
  result: 'W' | 'D' | 'L';
}

export interface TeamFormSummary {
  teamId: string;
  teamName: string;
  venue: 'home' | 'away';
  windowSize: number;
  sampleSize: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  avgGoalsFor: number | null;
  avgGoalsAgainst: number | null;
  pointsPerMatch: number | null;
  matches: FormMatch[];
}

export interface TeamDetail extends TeamItem {
  fixturesCount: number;
  homeForm: TeamFormSummary;
  awayForm: TeamFormSummary;
  recentFixtures: FixtureBrief[];
}

export interface FixtureDetail extends FixtureItem {
  homeForm: TeamFormSummary;
  awayForm: TeamFormSummary;
  missingData: string[];
  source: {
    providerKey: string | null;
    providerName: string | null;
    sourceUrl: string | null;
    observedAt: string | null;
  };
}

export interface OverviewCounts {
  competitions: number;
  seasons: number;
  teams: number;
  fixtures: number;
  finishedFixtures: number;
  scheduledFixtures: number;
  predictions: number;
  analysisJobs: number;
  ingestionRuns: number;
}
