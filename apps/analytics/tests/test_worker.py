from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
import pytest

from matchmind.api_client import ApiClient
from matchmind.worker import WorkerProcessingError, process_claimed_job


def _claim() -> dict[str, Any]:
    cutoff = datetime(2025, 6, 1, 12, 0, tzinfo=UTC)
    history = []
    for index in range(24):
        history.append(
            {
                "id": f"h{index}",
                "seasonId": "s1",
                "scheduledAt": (cutoff - timedelta(days=100 - index * 3))
                .isoformat()
                .replace("+00:00", "Z"),
                "homeTeamId": "home" if index % 2 == 0 else "other",
                "awayTeamId": "other" if index % 2 == 0 else "away",
                "homeScore": 2 if index % 2 == 0 else 1,
                "awayScore": 1 if index % 2 == 0 else 0,
            }
        )
    return {
        "job": {
            "id": "job_worker_1",
            "jobType": "MATCH_ANALYSIS",
            "status": "RUNNING",
            "contractVersion": "1.0",
            "fixtureId": "fx_target",
            "predictionCutoff": cutoff.isoformat().replace("+00:00", "Z"),
            "options": {"simulations": 200, "seed": 5},
            "attemptCount": 1,
            "maxAttempts": 3,
        },
        "fixture": {
            "id": "fx_target",
            "scheduledAt": cutoff.isoformat().replace("+00:00", "Z"),
            "homeTeam": {"id": "home", "name": "Home"},
            "awayTeam": {"id": "away", "name": "Away"},
        },
        "history": history,
        "sources": [
            {
                "providerKey": "openfootball",
                "name": "OpenFootball",
                "url": "https://example.test",
                "license": "CC0-1.0",
                "retrievedAt": "2025-05-31T00:00:00Z",
            }
        ],
    }


def test_process_claimed_job_posts_complete_payload() -> None:
    captured: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append(request)
        if request.url.path.endswith("/complete"):
            return httpx.Response(200, json={"jobId": "job_worker_1", "status": "SUCCEEDED"})
        return httpx.Response(404, json={"error": {"code": "NOT_FOUND", "message": "no"}})

    transport = httpx.MockTransport(handler)
    with ApiClient(
        base_url="http://127.0.0.1:3001", internal_token="test-token", transport=transport
    ) as api:
        summary = process_claimed_job(api, _claim())

    assert summary["status"] == "SUCCEEDED"
    assert summary["jobId"] == "job_worker_1"
    assert len(captured) == 1
    request = captured[0]
    assert request.headers["x-internal-token"] == "test-token"
    body = json.loads(request.content.decode("utf-8"))
    result = body["result"]
    assert result["contractVersion"] == "1.0"
    assert result["jobId"] == "job_worker_1"
    assert result["status"] == "SUCCEEDED"
    assert result["modelVersion"] == "poisson-baseline-1"
    assert abs(sum(result["probabilities"].values()) - 1.0) < 1e-9
    assert abs(sum(entry["probability"] for entry in result["scoreMatrix"]["entries"]) - 1.0) < 1e-9
    assert result["metadata"]["featureSetVersion"] == "1"
    assert result["sources"][0]["providerKey"] == "openfootball"


def test_process_claimed_job_rejects_missing_dataset() -> None:
    with (
        ApiClient(base_url="http://127.0.0.1:3001", internal_token="test-token") as api,
        pytest.raises(WorkerProcessingError) as excinfo,
    ):
        process_claimed_job(api, {"job": None})
    assert excinfo.value.code == "INVALID_CLAIM"
