from __future__ import annotations

from datetime import UTC, datetime
from enum import StrEnum
from typing import Any

from pydantic import AwareDatetime, Field, field_validator, model_validator

from matchmind.contracts.base import ContractModel
from matchmind.contracts.jobs import CONTRACT_VERSION, JobStatus


class DataQualityLevel(StrEnum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class DataQuality(ContractModel):
    level: DataQualityLevel
    missing_fields: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class ProbabilityDistribution(ContractModel):
    home_win: float = Field(ge=0, le=1)
    draw: float = Field(ge=0, le=1)
    away_win: float = Field(ge=0, le=1)

    @model_validator(mode="after")
    def probabilities_sum_to_one(self) -> ProbabilityDistribution:
        total = self.home_win + self.draw + self.away_win
        if abs(total - 1.0) > 1e-6:
            raise ValueError(f"1X2 probabilities must sum to 1 (got {total:.6f})")
        return self


class ExpectedGoals(ContractModel):
    home: float = Field(ge=0)
    away: float = Field(ge=0)
    total: float = Field(ge=0)


class Scoreline(ContractModel):
    home: int = Field(ge=0)
    away: int = Field(ge=0)
    probability: float = Field(ge=0, le=1)


class ScoreMatrix(ContractModel):
    max_goals: int = Field(ge=1)
    normalization: str = Field(min_length=1)
    entries: list[Scoreline]


class OverUnderMarket(ContractModel):
    line: float
    over: float = Field(ge=0, le=1)
    under: float = Field(ge=0, le=1)
    push: float = Field(default=0.0, ge=0, le=1)


class BttsMarket(ContractModel):
    yes: float = Field(ge=0, le=1)
    no: float = Field(ge=0, le=1)


class DerivedMarkets(ContractModel):
    over_under: list[OverUnderMarket] = Field(default_factory=list)
    btts: BttsMarket


class MonteCarloSummary(ContractModel):
    simulations: int = Field(ge=1)
    seed: int
    probabilities: ProbabilityDistribution
    over_under: list[OverUnderMarket] = Field(default_factory=list)
    btts: BttsMarket


class SourceRef(ContractModel):
    provider_key: str = Field(min_length=1)
    name: str = Field(min_length=1)
    url: str | None = None
    license: str | None = None
    retrieved_at: AwareDatetime | None = None


class AnalysisResult(ContractModel):
    contract_version: str = CONTRACT_VERSION
    job_id: str = Field(min_length=1)
    status: JobStatus
    model_version: str = Field(min_length=1)
    generated_at: datetime
    cutoff_at: AwareDatetime | None = None
    data_quality: DataQuality
    probabilities: ProbabilityDistribution
    expected_goals: ExpectedGoals | None = None
    score_matrix: ScoreMatrix | None = None
    markets: DerivedMarkets | None = None
    monte_carlo: MonteCarloSummary | None = None
    features: dict[str, Any] = Field(default_factory=dict)
    sources: list[SourceRef] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    metadata: dict[str, str] = Field(default_factory=dict)

    @field_validator("contract_version")
    @classmethod
    def check_version(cls, value: str) -> str:
        if value != CONTRACT_VERSION:
            raise ValueError(f"Unsupported contract version: {value}")
        return value

    @field_validator("generated_at")
    @classmethod
    def require_utc(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            raise ValueError("generated_at must be timezone-aware (UTC)")
        return value.astimezone(UTC)


class AnalysisError(ContractModel):
    code: str = Field(min_length=1)
    message: str = Field(min_length=1)
    retryable: bool
    details: list[Any] = Field(default_factory=list)
    correlation_id: str = Field(min_length=1)
