from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from matchmind.ingestion.providers.base import ProviderError
from matchmind.ingestion.providers.openfootball.catalog import CATALOG, SourceFile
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

SAMPLE_TXT = """= FA Cup 2024/25

▪ Round 1
  Fri Aug 16 2024
    20:00  Arsenal FC v Chelsea FC  2-1 (1-0)
  Sat Jan 4
           Liverpool FC v Everton FC  4-3 pen. (1-1, 0-1)
           Team A v Team B  [cancelled]
"""


class FakeClient:
    def __init__(self, files: dict[str, str]) -> None:
        self.files = files
        self.requests: list[str] = []

    def url_for(self, source: SourceFile) -> str:
        path = source.path
        return f"https://example.test/{path}"

    def fetch(self, source: SourceFile) -> FetchedResource:
        path = source.path
        self.requests.append(path)
        if path not in self.files:
            raise ProviderError("PROVIDER_RESOURCE_NOT_FOUND", f"missing {path}", retryable=False)
        content = self.files[path].encode("utf-8")
        return FetchedResource(
            url=self.url_for(source),
            content=content,
            content_hash=hashlib.sha256(content).hexdigest(),
            retrieved_at=datetime(2026, 1, 1, tzinfo=UTC),
        )

    def head(self, source: SourceFile) -> dict[str, object]:
        return {
            "ok": True,
            "url": self.url_for(source),
            "status": 200,
            "contentLength": "1",
        }


def test_catalog_covers_requested_countries_and_international_competitions() -> None:
    countries = {spec.country for spec in CATALOG.values()}
    expected_countries = {
        "Colombia",
        "Brasil",
        "Argentina",
        "México",
        "España",
        "Italia",
        "Inglaterra",
        "UEFA",
        "CONMEBOL",
    }
    assert expected_countries <= countries
    for key in ("uefa.cl", "uefa.el", "uefa.conf", "copa.l", "copa.s"):
        assert CATALOG[key].type == "INTERNATIONAL"
    assert CATALOG["en.1"].type == "LEAGUE"
    assert CATALOG["en.5"].type == "LEAGUE"
    assert CATALOG["it.3a"].type == "LEAGUE"
    assert CATALOG["es.cup"].type == "CUP"
    assert "2024-25" in CATALOG["en.1"].sources
    assert "2026-27" in CATALOG["en.1"].sources
    descriptor = OpenFootballProvider(client=object()).descriptor  # type: ignore[arg-type]
    assert [entry.key for entry in descriptor.competition_catalog] == list(CATALOG)
    assert any(
        entry.key == "copa.l" and entry.type == "INTERNATIONAL"
        for entry in descriptor.competition_catalog
    )


def test_build_payload_normalizes_entities_and_is_deterministic(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    client = FakeClient({"2024-25/en.1.json": json.dumps(SAMPLE)})
    provider = OpenFootballProvider(client=client)  # type: ignore[arg-type]

    payload = provider.build_payload(competitions=["en.1"], seasons=["2024-25"])
    again = OpenFootballProvider(client=client).build_payload(
        competitions=["en.1"], seasons=["2024-25"]
    )

    assert payload.provider_key == "openfootball"
    assert [competition.external_id for competition in payload.competitions] == ["en.1"]
    assert payload.competitions[0].type == "LEAGUE"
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
    assert payload.raw_records[0].format == "json"
    assert payload.raw_records[0].storage_ref == "data/raw/openfootball/2024-25/en.1.json"
    assert (tmp_path / "raw" / "openfootball" / "2024-25" / "en.1.json").exists()
    assert payload.issues == []


def test_build_payload_parses_football_txt_and_saves_txt_snapshot(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    client = FakeClient({"2024-25/facup.txt": SAMPLE_TXT})
    payload = OpenFootballProvider(client=client).build_payload(  # type: ignore[arg-type]
        competitions=["en.fa.cup"], seasons=["2024-25"]
    )

    assert payload.competitions[0].external_id == "en.fa.cup"
    assert payload.competitions[0].type == "CUP"
    assert payload.raw_records[0].format == "txt"
    assert payload.raw_records[0].storage_ref == "data/raw/openfootball/2024-25/en.fa.cup.txt"
    assert (tmp_path / "raw" / "openfootball" / "2024-25" / "en.fa.cup.txt").exists()
    assert len(payload.fixtures) == 2
    assert payload.fixtures[0].home_score == 2 and payload.fixtures[0].away_score == 1
    assert payload.fixtures[1].home_score == 1 and payload.fixtures[1].away_score == 1
    assert payload.fixtures[1].scheduled_at == datetime(2025, 1, 4, 0, 0, tzinfo=UTC)
    assert any(issue.code == "MATCH_NOT_PLAYED" for issue in payload.issues)


def test_international_teams_use_country_suffix_for_identity(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    data = {
        "name": "UEFA Champions League 2024/25",
        "matches": [
            {
                "round": "League, Matchday 1",
                "date": "2024-09-17",
                "time": "20:00",
                "team1": "Arsenal FC (ENG)",
                "team2": "Real Madrid CF (ESP)",
                "score": {"ft": [2, 1]},
            }
        ],
    }
    client = FakeClient({"2024-25/uefa.cl.json": json.dumps(data)})
    payload = OpenFootballProvider(client=client).build_payload(  # type: ignore[arg-type]
        competitions=["uefa.cl"], seasons=["2024-25"]
    )
    assert payload.competitions[0].country == "UEFA"
    assert payload.competitions[0].type == "INTERNATIONAL"
    assert {team.external_id for team in payload.teams} == {
        "team:eng:arsenal-fc",
        "team:esp:real-madrid-cf",
    }
    assert {team.country for team in payload.teams} == {"Inglaterra", "España"}
    assert payload.fixtures[0].home_team_external_id == "team:eng:arsenal-fc"


def test_dry_run_does_not_write_raw_snapshot(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    client = FakeClient({"2024-25/en.1.json": json.dumps(SAMPLE)})
    payload = OpenFootballProvider(client=client).build_payload(  # type: ignore[arg-type]
        competitions=["en.1"], seasons=["2024-25"], include_raw=False
    )

    assert payload.raw_records[0].storage_ref is None
    assert list(tmp_path.iterdir()) == []


def test_records_issues_for_missing_files_and_unknown_inputs(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    client = FakeClient({"2024-25/en.1.json": json.dumps(SAMPLE)})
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

    with pytest.raises(ProviderError) as no_resources:
        provider.build_payload(competitions=["co.1"], seasons=["2026-27"])
    assert no_resources.value.code == "NO_RESOURCES"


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
    client = FakeClient({"2024-25/en.1.json": json.dumps(data)})
    payload = OpenFootballProvider(client=client).build_payload(  # type: ignore[arg-type]
        competitions=["en.1"], seasons=["2024-25"], include_raw=False
    )
    assert len(payload.teams) == 3
