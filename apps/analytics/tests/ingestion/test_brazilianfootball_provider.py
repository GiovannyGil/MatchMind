from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from matchmind.ingestion.providers.base import ProviderError
from matchmind.ingestion.providers.brazilianfootball.catalog import CATALOG, SEASONS
from matchmind.ingestion.providers.brazilianfootball.parser import (
    BrazilianFootballParseError,
    normalize_team_name,
    parse_cdb_json,
)
from matchmind.ingestion.providers.brazilianfootball.provider import (
    BrazilianFootballProvider,
)
from matchmind.ingestion.providers.openfootball.catalog import (
    CATALOG as OPENFOOTBALL_CATALOG,
)
from matchmind.ingestion.providers.openfootball.catalog import SourceFile
from matchmind.ingestion.providers.openfootball.client import FetchedResource

SAMPLE = {
    "001": {
        "Date": "21/02/2024",
        "Time": "19:15",
        "Home": "Sousa / PB",
        "Away": "Cruzeiro / MG",
        "Result": "2 X 0",
    },
    "002": {
        "Date": "22/02/2024",
        "Time": "20:00",
        "Home": "Flamengo / RJ",
        "Away": "Palmeiras / SP",
        "Result": "1 X 1",
    },
}


class FakeClient:
    def __init__(self, files: dict[str, str]) -> None:
        self.files = files

    def url_for(self, source: SourceFile) -> str:
        return f"https://example.test/{source.path}"

    def fetch(self, source: SourceFile) -> FetchedResource:
        if source.path not in self.files:
            raise ProviderError(
                "PROVIDER_RESOURCE_NOT_FOUND", f"missing {source.path}", retryable=False
            )
        content = self.files[source.path].encode("utf-8")
        return FetchedResource(
            url=self.url_for(source),
            content=content,
            content_hash=hashlib.sha256(content).hexdigest(),
            retrieved_at=datetime(2026, 12, 29, tzinfo=UTC),
        )

    def head(self, source: SourceFile) -> dict[str, object]:
        return {"ok": True, "url": self.url_for(source), "status": 200, "contentLength": "1"}


def test_catalog_only_targets_seasons_absent_from_openfootball() -> None:
    assert SEASONS == ["2024", "2026"]
    openfootball_seasons = set(OPENFOOTBALL_CATALOG["br.cup"].sources)
    assert not (set(CATALOG["br.cup"].sources) & openfootball_seasons)


def test_parse_cdb_json_converts_local_time_and_normalizes_team_names() -> None:
    matches, issues = parse_cdb_json(json.dumps(SAMPLE), source_url="https://example.test/cdb.json")
    assert issues == []
    first = matches[0]
    assert normalize_team_name("Sousa / PB") == "Sousa PB"
    assert first.home_name == "Sousa PB"
    assert first.away_name == "Cruzeiro MG"
    assert first.home_score == 2
    assert first.away_score == 0
    assert first.scheduled_at == datetime(2024, 2, 21, 22, 15, tzinfo=UTC)
    assert matches[1].home_name == "Flamengo RJ"
    assert matches[1].home_score == 1 and matches[1].away_score == 1


def test_parse_cdb_json_reports_invalid_records() -> None:
    broken = {
        "001": {
            "Date": "bad",
            "Time": "19:15",
            "Home": "A / BA",
            "Away": "B / BA",
            "Result": "1 X 0",
        },
        "002": {"Date": "21/02/2024", "Time": "19:15", "Home": "A / BA", "Away": "B / BA"},
    }
    matches, issues = parse_cdb_json(json.dumps(broken), source_url="https://example.test/cdb.json")
    assert matches == []
    assert {issue.code for issue in issues} == {"INVALID_DATE", "INVALID_SCORE"}
    with pytest.raises(BrazilianFootballParseError):
        parse_cdb_json("[]", source_url="https://example.test/cdb.json")


def test_brazilian_provider_builds_payload(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    client = FakeClient(
        {"results/processed/CdB_2024_games.json": json.dumps(SAMPLE)}
    )
    provider = BrazilianFootballProvider(client=client)  # type: ignore[arg-type]
    payload = provider.build_payload(competitions=["br.cup"], seasons=["2024"])

    assert [competition.external_id for competition in payload.competitions] == ["br.cup"]
    assert [season.label for season in payload.seasons] == ["2024"]
    assert len(payload.raw_records) == 1
    assert payload.raw_records[0].storage_ref is not None
    fixtures = {fixture.external_id: fixture for fixture in payload.fixtures}
    assert set(fixtures) == {
        "fixture:brazilianfootball:br.cup:2024:001",
        "fixture:brazilianfootball:br.cup:2024:002",
    }
    first = fixtures["fixture:brazilianfootball:br.cup:2024:001"]
    assert first.season_external_id == "br.cup:2024"
    assert first.home_team_external_id == "team:bra:sousa-pb"
    assert first.away_team_external_id == "team:bra:cruzeiro-mg"
    assert first.status == "FINISHED"
    assert first.home_score == 2 and first.away_score == 0
    assert first.scheduled_at == datetime(2024, 2, 21, 22, 15, tzinfo=UTC)
    assert any(team.name == "Flamengo RJ" and team.country == "Brasil" for team in payload.teams)


def test_brazilian_provider_rejects_unknown_competition() -> None:
    provider = BrazilianFootballProvider(client=FakeClient({}))  # type: ignore[arg-type]
    with pytest.raises(ProviderError) as excinfo:
        provider.build_payload(competitions=["br.1"])
    assert excinfo.value.code == "INVALID_COMPETITION"
