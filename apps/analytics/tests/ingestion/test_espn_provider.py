from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from matchmind.ingestion.providers.base import ProviderError
from matchmind.ingestion.providers.espn.catalog import ESPN_CATALOG, SEASONS, season_for_date
from matchmind.ingestion.providers.espn.client import EspnClient
from matchmind.ingestion.providers.espn.parser import EspnParseError, parse_espn_scoreboard
from matchmind.ingestion.providers.espn.provider import EspnPublicProvider
from matchmind.ingestion.providers.openfootball.catalog import CATALOG as OPENFOOTBALL_CATALOG
from matchmind.ingestion.providers.openfootball.client import FetchedResource


def _event(
    event_id: str,
    date: str,
    home: str,
    away: str,
    *,
    status_name: str = "STATUS_SCHEDULED",
    completed: bool = False,
    state: str = "pre",
    home_score: str = "0",
    away_score: str = "0",
    home_id: str = "10",
    away_id: str = "20",
    round_note: str | None = None,
) -> dict[str, object]:
    competition: dict[str, object] = {
        "competitors": [
            {
                "homeAway": "home",
                "score": home_score,
                "team": {"id": home_id, "displayName": home},
            },
            {
                "homeAway": "away",
                "score": away_score,
                "team": {"id": away_id, "displayName": away},
            },
        ],
    }
    if round_note:
        competition["altGameNote"] = round_note
    return {
        "id": event_id,
        "date": date,
        "status": {
            "type": {
                "name": status_name,
                "completed": completed,
                "state": state,
            }
        },
        "competitions": [competition],
    }


def _payload(*events: dict[str, object]) -> str:
    return json.dumps({"events": list(events)})


class FakeEspnClient:
    def __init__(self, files: dict[tuple[str, int], str]) -> None:
        self.files = files
        self.requests: list[tuple[str, int]] = []

    def url_for(self, slug: str, year: int, *, limit: int = 1000) -> str:
        return f"https://example.test/{slug}/{year}?limit={limit}"

    def fetch_year(self, slug: str, year: int) -> FetchedResource:
        self.requests.append((slug, year))
        if (slug, year) not in self.files:
            raise ProviderError(
                "PROVIDER_RESOURCE_NOT_FOUND", f"missing {slug} {year}", retryable=False
            )
        content = self.files[(slug, year)].encode("utf-8")
        return FetchedResource(
            url=self.url_for(slug, year),
            content=content,
            content_hash=hashlib.sha256(content).hexdigest(),
            retrieved_at=datetime(2026, 12, 29, tzinfo=UTC),
        )

    def check(self, slug: str, year: int) -> dict[str, object]:
        return {"ok": True, "url": self.url_for(slug, year), "status": 200, "contentLength": "1"}


def test_espn_catalog_only_targets_seasons_absent_from_openfootball() -> None:
    assert SEASONS
    for key, spec in ESPN_CATALOG.items():
        assert key in OPENFOOTBALL_CATALOG
        openfootball_seasons = set(OPENFOOTBALL_CATALOG[key].sources)
        assert not (set(spec.seasons) & openfootball_seasons)
    assert season_for_date("cross", 2026, 2) == "2025-26"
    assert season_for_date("cross", 2026, 7) == "2026-27"
    assert season_for_date("calendar", 2026, 2) == "2026"


def test_parse_espn_scoreboard_maps_statuses_and_excludes_shootout() -> None:
    body = _payload(
        _event(
            "1",
            "2026-02-01T23:00Z",
            "Local A",
            "Visitante B",
            status_name="STATUS_FINAL_PEN",
            completed=True,
            state="post",
            home_score="1",
            away_score="1",
            round_note="Liga MX, Clausura - Finals",
        ),
        _event("2", "2026-08-15T18:00Z", "Local C", "Visitante D"),
        _event(
            "3",
            "2026-09-01T18:00Z",
            "Local E",
            "Visitante F",
            status_name="STATUS_POSTPONED",
            state="pre",
        ),
    )
    parsed = {event.event_id: event for event in parse_espn_scoreboard(body)}
    assert parsed["1"].status == "FINISHED"
    assert parsed["1"].home_score == 1
    assert parsed["1"].away_score == 1
    assert parsed["1"].round == "Clausura - Finals"
    assert parsed["2"].status == "SCHEDULED"
    assert parsed["2"].home_score is None
    assert parsed["3"].status == "SKIPPED"
    assert parsed["3"].skip_code == "MATCH_POSTPONED"
    with pytest.raises(EspnParseError):
        parse_espn_scoreboard("not json")
    with pytest.raises(EspnParseError):
        parse_espn_scoreboard("{}")


def test_espn_provider_builds_payload_only_for_requested_seasons(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("MATCHMIND_DATA_DIR", str(tmp_path))
    files = {
        ("mex.1", 2025): _payload(
            _event("e1", "2025-12-01T02:00Z", "Local A", "Visitante B"),
        ),
        ("mex.1", 2026): _payload(
            _event(
                "e2",
                "2026-02-01T23:00Z",
                "Local A",
                "Visitante B",
                status_name="STATUS_FINAL_PEN",
                completed=True,
                state="post",
                home_score="1",
                away_score="1",
                round_note="Liga MX, Clausura - Finals",
            ),
            _event("e3", "2026-08-15T18:00Z", "Local A", "Visitante C"),
            _event(
                "e4",
                "2026-09-01T18:00Z",
                "Local C",
                "Visitante D",
                status_name="STATUS_POSTPONED",
                state="pre",
            ),
        ),
        ("mex.1", 2027): _payload(
            _event("e3", "2026-08-15T18:00Z", "Local A", "Visitante C"),
        ),
    }
    client = FakeEspnClient(files)
    provider = EspnPublicProvider(client=client)  # type: ignore[arg-type]
    payload = provider.build_payload(competitions=["mx.1"], seasons=["2025-26", "2026-27"])

    assert [competition.external_id for competition in payload.competitions] == ["mx.1"]
    assert [season.label for season in payload.seasons] == ["2025/26", "2026/27"]
    assert len(payload.raw_records) == 3
    assert client.requests == [("mex.1", 2025), ("mex.1", 2026), ("mex.1", 2027)]
    fixtures = {fixture.external_id: fixture for fixture in payload.fixtures}
    assert set(fixtures) == {"fixture:espn:mx.1:e1", "fixture:espn:mx.1:e2", "fixture:espn:mx.1:e3"}
    finished = fixtures["fixture:espn:mx.1:e2"]
    assert finished.season_external_id == "mx.1:2025-26"
    assert finished.status == "FINISHED"
    assert finished.home_score == 1
    assert finished.away_score == 1
    assert finished.round == "Clausura - Finals"
    scheduled = fixtures["fixture:espn:mx.1:e3"]
    assert scheduled.season_external_id == "mx.1:2026-27"
    assert scheduled.status == "SCHEDULED"
    assert scheduled.home_score is None
    assert any(issue.code == "MATCH_POSTPONED" for issue in payload.issues)
    assert any(
        team.external_id == "team:espn:10" and team.country == "México" for team in payload.teams
    )
    assert all(team.country == "México" for team in payload.teams)


def test_espn_provider_rejects_unknown_competition() -> None:
    provider = EspnPublicProvider(client=FakeEspnClient({}))  # type: ignore[arg-type]
    with pytest.raises(ProviderError) as excinfo:
        provider.build_payload(competitions=["copa.do.brasil"])
    assert excinfo.value.code == "INVALID_COMPETITION"


def test_espn_client_url_and_transport() -> None:
    import httpx

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.params["dates"] == "2026"
        assert request.url.params["limit"] == "1000"
        return httpx.Response(200, json={"events": []})

    client = EspnClient(
        base_url="https://example.test/soccer",
        transport=httpx.MockTransport(handler),
    )
    resource = client.fetch_year("eng.1", 2026)
    assert resource.url == "https://example.test/soccer/eng.1/scoreboard?dates=2026&limit=1000"
    assert b'"events":[]' in resource.content
    client.close()
