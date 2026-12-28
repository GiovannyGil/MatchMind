from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from matchmind.ingestion.providers.base import ProviderError
from matchmind.ingestion.providers.openfootball.client import FetchedResource
from matchmind.ingestion.providers.openfootball.provider import OpenFootballProvider

SAMPLE = {
    "name": "English Premier League 2024/25",
    "matches": [
        {
            "round": "Matchday 1",
            "date": "2024-08-16",
            "time": "20:00",
            "team1": "Manchester United FC",
            "team2": "Fulham FC",
            "score": {"ht": [1, 0], "ft": [1, 0]},
        },
        {
            "round": "Matchday 1",
            "date": "2024-08-17",
            "team1": "Arsenal FC",
            "team2": "Wolverhampton Wanderers FC",
            "score": [2, 0],
        },
        {
            "round": "Matchday 1",
            "date": "2024-08-18",
            "team1": "Chelsea FC",
            "team2": "Manchester City FC",
        },
    ],
}


class FakeClient:
    def __init__(self, files: dict[tuple[str, str], str]) -> None:
        self.files = files
        self.requests: list[tuple[str, str]] = []

    def url_for(self, season: str, competition: str) -> str:
        return f"https://example.test/{season}/{competition}.json"

    def fetch(self, season: str, competition: str) -> FetchedResource:
        self.requests.append((season, competition))
        key = (season, competition)
        if key not in self.files:
            raise ProviderError("PROVIDER_RESOURCE_NOT_FOUND", f"missing {key}", retryable=False)
        content = self.files[key].encode("utf-8")
        import hashlib

        return FetchedResource(
            url=self.url_for(season, competition),
            content=content,
            content_hash=hashlib.sha256(content).hexdigest(),
            retrieved_at=datetime(2026, 1, 1, tzinfo=UTC),
        )

    def head(self, season: str, competition: str) -> dict[str, object]:
        return {
            "ok": True,
            "url": self.url_for(season, competition),
            "status": 200,
            "contentLength": "1",
        }


def test_build_payload_normalizes_entities_and_is_deterministic(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    client = FakeClient({("2024-25", "en.1"): json.dumps(SAMPLE)})
    provider = OpenFootballProvider(client=client)  # type: ignore[arg-type]

    payload = provider.build_payload(competitions=["en.1"], seasons=["2024-25"])
    again = OpenFootballProvider(client=client).build_payload(
        competitions=["en.1"], seasons=["2024-25"]
    )

    assert payload.provider_key == "openfootball"
    assert [competition.external_id for competition in payload.competitions] == ["en.1"]
    assert payload.seasons[0].external_id == "en.1:2024-25"
    assert payload.seasons[0].label == "2024/25"
    assert payload.seasons[0].start_date == "2024-08-16"
    assert payload.seasons[0].end_date == "2024-08-18"
    assert len(payload.teams) == 6
    assert {team.external_id for team in payload.teams} == {
        "team:eng:manchester-united-fc",
        "team:eng:fulham-fc",
        "team:eng:arsenal-fc",
        "team:eng:wolverhampton-wanderers-fc",
        "team:eng:chelsea-fc",
        "team:eng:manchester-city-fc",
    }
    assert len(payload.fixtures) == 3
    statuses = [fixture.status for fixture in payload.fixtures]
    assert statuses == ["FINISHED", "FINISHED", "SCHEDULED"]
    assert payload.fixtures[2].home_score is None
    assert [fixture.external_id for fixture in payload.fixtures] == [
        fixture.external_id for fixture in again.fixtures
    ]
    assert len(payload.raw_records) == 1
    assert payload.raw_records[0].storage_ref == "data/raw/openfootball/2024-25/en.1.json"
    assert (tmp_path / "raw" / "openfootball" / "2024-25" / "en.1.json").exists()
    assert payload.issues == []


def test_dry_run_does_not_write_raw_snapshot(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    client = FakeClient({("2024-25", "en.1"): json.dumps(SAMPLE)})
    payload = OpenFootballProvider(client=client).build_payload(  # type: ignore[arg-type]
        competitions=["en.1"], seasons=["2024-25"], include_raw=False
    )

    assert payload.raw_records[0].storage_ref is None
    assert list(tmp_path.iterdir()) == []


def test_records_issues_for_missing_files_and_unknown_inputs(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    client = FakeClient({("2024-25", "en.1"): json.dumps(SAMPLE)})
    provider = OpenFootballProvider(client=client)  # type: ignore[arg-type]

    with pytest.raises(ProviderError) as invalid_competition:
        provider.build_payload(competitions=["xx.1"], seasons=["2024-25"])
    assert invalid_competition.value.code == "INVALID_COMPETITION"

    with pytest.raises(ProviderError) as invalid_season:
        provider.build_payload(competitions=["en.1"], seasons=["1999-00"])
    assert invalid_season.value.code == "INVALID_SEASON"

    payload = provider.build_payload(competitions=["en.1"], seasons=["2023-24", "2024-25"])
    assert len(payload.fixtures) == 3
    assert any(issue.code == "PROVIDER_RESOURCE_NOT_FOUND" for issue in payload.issues)

    with pytest.raises(ProviderError) as all_failed:
        provider.build_payload(competitions=["en.1"], seasons=["2023-24"])
    assert all_failed.value.code == "PROVIDER_FETCH_FAILED"


def test_deduplicates_team_display_names_within_payload(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    data = {
        "name": "Test",
        "matches": [
            {
                "date": "2024-01-01",
                "team1": "Arsenal FC",
                "team2": "Chelsea FC",
                "score": {"ft": [1, 0]},
            },
            {
                "date": "2024-01-02",
                "team1": "Arsenal FC",
                "team2": "Liverpool FC",
                "score": {"ft": [1, 1]},
            },
        ],
    }
    client = FakeClient({("2024-25", "en.1"): json.dumps(data)})
    payload = OpenFootballProvider(client=client).build_payload(  # type: ignore[arg-type]
        competitions=["en.1"], seasons=["2024-25"], include_raw=False
    )
    assert len(payload.teams) == 3
