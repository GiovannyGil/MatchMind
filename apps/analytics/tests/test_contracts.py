from datetime import datetime, timedelta, timezone

import pytest
from pydantic import ValidationError

from matchmind.contracts import (
    AnalysisError,
    AnalysisJob,
    AnalysisResult,
    DataQuality,
    DataQualityLevel,
    JobStatus,
    JobType,
    ProbabilityDistribution,
)


def test_analysis_job_serializes_camel_case() -> None:
    job = AnalysisJob.model_validate(
        {
            "contractVersion": "1.0",
            "jobId": "job_123",
            "jobType": "MATCH_ANALYSIS",
            "requestedAt": "2026-01-01T12:00:00Z",
            "predictionCutoff": "2026-01-01T12:00:00Z",
            "fixtureId": "fixture_456",
            "options": {
                "includeLineupScenarios": True,
                "markets": ["1X2"],
            },
        }
    )

    payload = job.model_dump(mode="json")

    assert job.job_type is JobType.MATCH_ANALYSIS
    assert payload["jobId"] == "job_123"
    assert payload["predictionCutoff"] == "2026-01-01T12:00:00Z"
    assert payload["options"] == {
        "includeLineupScenarios": True,
        "markets": ["1X2"],
    }


def test_analysis_job_rejects_unknown_fields() -> None:
    with pytest.raises(ValidationError):
        AnalysisJob.model_validate(
            {
                "jobId": "job_123",
                "jobType": "MATCH_ANALYSIS",
                "requestedAt": "2026-01-01T12:00:00Z",
                "predictionCutoff": "2026-01-01T12:00:00Z",
                "fixtureId": "fixture_456",
                "unexpected": True,
            }
        )


def test_probabilities_must_be_in_range_and_sum_to_one() -> None:
    with pytest.raises(ValidationError):
        ProbabilityDistribution(home_win=0.5, draw=0.3, away_win=0.3)

    with pytest.raises(ValidationError):
        ProbabilityDistribution(home_win=-0.1, draw=0.6, away_win=0.5)

    probs = ProbabilityDistribution(home_win=0.38, draw=0.29, away_win=0.33)
    assert probs.model_dump(by_alias=True) == {
        "homeWin": 0.38,
        "draw": 0.29,
        "awayWin": 0.33,
    }


def test_analysis_result_requires_utc_timestamp_and_camel_case() -> None:
    result = AnalysisResult(
        job_id="job_123",
        status=JobStatus.SUCCEEDED,
        model_version="poisson-baseline-1",
        generated_at=datetime(2026, 1, 1, 14, 0, tzinfo=timezone(timedelta(hours=2))),
        data_quality=DataQuality(level=DataQualityLevel.MEDIUM, warnings=["limited sample"]),
        probabilities=ProbabilityDistribution(home_win=0.38, draw=0.29, away_win=0.33),
        metadata={"featureSetVersion": "1"},
    )

    payload = result.model_dump(mode="json")

    assert payload["jobId"] == "job_123"
    assert payload["generatedAt"] == "2026-01-01T12:00:00Z"
    assert payload["dataQuality"] == {
        "level": "MEDIUM",
        "missingFields": [],
        "warnings": ["limited sample"],
    }

    with pytest.raises(ValidationError):
        AnalysisResult(
            job_id="job_123",
            status=JobStatus.SUCCEEDED,
            model_version="poisson-baseline-1",
            generated_at=datetime(2026, 1, 1, 12, 0),
            data_quality=DataQuality(level=DataQualityLevel.HIGH),
            probabilities=ProbabilityDistribution(home_win=0.4, draw=0.3, away_win=0.3),
        )


def test_analysis_error_shape() -> None:
    error = AnalysisError(
        code="MISSING_DATA",
        message="Fixture has insufficient statistics.",
        retryable=False,
        correlation_id="corr_1",
    )
    assert error.model_dump(mode="json") == {
        "code": "MISSING_DATA",
        "message": "Fixture has insufficient statistics.",
        "retryable": False,
        "details": [],
        "correlationId": "corr_1",
    }
