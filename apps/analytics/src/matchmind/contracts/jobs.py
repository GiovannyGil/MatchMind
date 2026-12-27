from datetime import UTC, datetime
from enum import StrEnum

from pydantic import AwareDatetime, Field, field_validator

from matchmind.contracts.base import ContractModel

CONTRACT_VERSION = "1.0"


class JobStatus(StrEnum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    RETRY_WAIT = "RETRY_WAIT"
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class JobType(StrEnum):
    MATCH_ANALYSIS = "MATCH_ANALYSIS"


class AnalysisOptions(ContractModel):
    include_lineup_scenarios: bool = False
    markets: list[str] = Field(default_factory=lambda: ["1X2", "TOTAL_GOALS"])


class AnalysisJob(ContractModel):
    contract_version: str = CONTRACT_VERSION
    job_id: str = Field(min_length=1)
    job_type: JobType
    requested_at: AwareDatetime
    prediction_cutoff: AwareDatetime
    fixture_id: str = Field(min_length=1)
    options: AnalysisOptions = Field(default_factory=AnalysisOptions)

    @field_validator("contract_version")
    @classmethod
    def check_version(cls, value: str) -> str:
        if value != CONTRACT_VERSION:
            raise ValueError(f"Unsupported contract version: {value}")
        return value

    @field_validator("requested_at", "prediction_cutoff")
    @classmethod
    def normalize_to_utc(cls, value: datetime) -> datetime:
        return value.astimezone(UTC)
