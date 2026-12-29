from datetime import datetime
from typing import Any, Literal

from pydantic import AwareDatetime, Field

from matchmind.contracts.base import ContractModel

FixtureStatus = Literal["SCHEDULED", "FINISHED"]


class ProviderCompetition(ContractModel):
    key: str
    name: str
    country: str | None = None
    type: str | None = None
    seasons: list[str] = Field(default_factory=list)


class ProviderDescriptor(ContractModel):
    key: str
    name: str
    kind: str
    description: str
    homepage_url: str
    license_name: str
    license_url: str
    terms_url: str | None = None
    decision: str
    commercial_use_allowed: bool | None = None
    ml_training_allowed: bool | None = None
    redistribution_allowed: bool | None = None
    coverage: list[str] = Field(default_factory=list)
    available_competitions: list[str] = Field(default_factory=list)
    competition_catalog: list[ProviderCompetition] = Field(default_factory=list)
    default_competitions: list[str] = Field(default_factory=list)
    seasons: list[str] = Field(default_factory=list)
    requires_credentials: bool = False
    configured: bool = True
    fields_available: list[str] = Field(default_factory=list)
    fields_not_available: list[str] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)


class NormalizedCompetition(ContractModel):
    external_id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    country: str | None = None
    type: str | None = None


class NormalizedSeason(ContractModel):
    external_id: str = Field(min_length=1)
    competition_external_id: str = Field(min_length=1)
    label: str = Field(min_length=1)
    start_date: str | None = None
    end_date: str | None = None


class NormalizedTeam(ContractModel):
    external_id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    country: str | None = None


class NormalizedFixture(ContractModel):
    external_id: str = Field(min_length=1)
    competition_external_id: str = Field(min_length=1)
    season_external_id: str = Field(min_length=1)
    home_team_external_id: str = Field(min_length=1)
    away_team_external_id: str = Field(min_length=1)
    scheduled_at: AwareDatetime
    status: FixtureStatus
    home_score: int | None = None
    away_score: int | None = None
    round: str | None = None
    source_url: str | None = None
    observed_at: AwareDatetime


class RawRecordRef(ContractModel):
    external_id: str = Field(min_length=1)
    entity_type: str = Field(min_length=1)
    source_url: str = Field(min_length=1)
    content_hash: str = Field(min_length=1)
    format: str = "json"
    storage_ref: str | None = None
    size_bytes: int | None = None
    retrieved_at: AwareDatetime


class IngestIssue(ContractModel):
    stage: str
    code: str
    message: str
    details: dict[str, Any] = Field(default_factory=dict)
    source_ref: str | None = None


class IngestionPayload(ContractModel):
    provider_key: str = Field(min_length=1)
    competitions: list[NormalizedCompetition] = Field(default_factory=list)
    seasons: list[NormalizedSeason] = Field(default_factory=list)
    teams: list[NormalizedTeam] = Field(default_factory=list)
    fixtures: list[NormalizedFixture] = Field(default_factory=list)
    raw_records: list[RawRecordRef] = Field(default_factory=list)
    issues: list[IngestIssue] = Field(default_factory=list)


class IngestionSummary(ContractModel):
    provider: str
    mode: str
    files_processed: int = 0
    competitions: int = 0
    seasons: int = 0
    teams: int = 0
    matches_read: int = 0
    matches_finished: int = 0
    matches_scheduled: int = 0
    issues: int = 0
    issue_samples: list[dict[str, str]] = Field(default_factory=list)
    records_inserted: int = 0
    records_updated: int = 0
    records_skipped: int = 0
    records_failed: int = 0
    run_id: str | None = None
    duration_ms: int | None = None
    observed_at: datetime | None = None
