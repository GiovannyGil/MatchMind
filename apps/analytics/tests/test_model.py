from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Any

from matchmind.contracts.results import AnalysisResult
from matchmind.statistics.model import (
    MODEL_LABEL,
    MatchRecord,
    ModelOptions,
    build_analysis_result,
    predict_baseline,
    resolve_options,
)
from matchmind.statistics.validation import validate_analysis_result

CUTOFF = datetime(2025, 6, 1, 12, 0, tzinfo=UTC)


def _job(**options: Any) -> dict[str, Any]:
    return {
        "id": "job_test_1",
        "predictionCutoff": CUTOFF.isoformat().replace("+00:00", "Z"),
        "options": {"simulations": 1000, "seed": 11, **options},
    }


def _fixture() -> dict[str, Any]:
    return {
        "id": "fixture_target",
        "scheduledAt": CUTOFF.isoformat().replace("+00:00", "Z"),
        "homeTeam": {"id": "team_home", "name": "Local FC"},
        "awayTeam": {"id": "team_away", "name": "Visitante FC"},
    }


def _make_history(
    count: int, start: datetime = datetime(2024, 1, 1, tzinfo=UTC)
) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for index in range(count):
        home_is_target_home = index % 2 == 0
        rows.append(
            {
                "id": f"hist_{index}",
                "seasonId": "season_1",
                "scheduledAt": (start + timedelta(days=3 * index))
                .isoformat()
                .replace("+00:00", "Z"),
                "homeTeamId": "team_home" if home_is_target_home else "team_away",
                "awayTeamId": "team_other" if home_is_target_home else "team_home",
                "homeScore": 2 if home_is_target_home else 1,
                "awayScore": 1 if home_is_target_home else 0,
            }
        )
    return rows


def _make_away_history(count: int) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    start = datetime(2024, 1, 2, tzinfo=UTC)
    for index in range(count):
        rows.append(
            {
                "id": f"away_hist_{index}",
                "seasonId": "season_1",
                "scheduledAt": (start + timedelta(days=3 * index))
                .isoformat()
                .replace("+00:00", "Z"),
                "homeTeamId": "team_other",
                "awayTeamId": "team_away",
                "homeScore": 1 if index % 3 else 2,
                "awayScore": 0,
            }
        )
    return rows


def _history() -> list[dict[str, Any]]:
    return _make_history(40) + _make_away_history(40)


def test_build_analysis_result_matches_contract_and_validators() -> None:
    result = build_analysis_result(
        job=_job(),
        fixture=_fixture(),
        history=_history(),
        sources=[
            {
                "providerKey": "openfootball",
                "name": "OpenFootball",
                "url": "https://example.test/en.1.json",
                "license": "CC0-1.0",
                "retrievedAt": "2025-05-31T10:00:00Z",
            }
        ],
        now=datetime(2025, 6, 1, 12, 5, tzinfo=UTC),
    )
    assert isinstance(result, AnalysisResult)
    assert result.model_version == MODEL_LABEL
    assert result.data_quality.level.value == "HIGH"
    assert result.monte_carlo is not None
    assert result.monte_carlo.seed == 11
    assert result.markets is not None
    assert result.score_matrix is not None
    assert result.expected_goals is not None
    assert result.expected_goals.home > 0
    assert result.features["historyMatches"] == 80
    assert result.features["homeWindowMatches"] == 10
    assert result.sources[0].provider_key == "openfootball"
    assert validate_analysis_result(result) == []

    serialized = result.model_dump(mode="json", by_alias=True)
    assert serialized["contractVersion"] == "1.0"
    assert serialized["probabilities"]["homeWin"] > serialized["probabilities"]["awayWin"]
    assert "home_win" not in serialized["probabilities"]
    assert serialized["dataQuality"]["level"] == "HIGH"
    revalidated = AnalysisResult.model_validate(serialized)
    assert revalidated.job_id == "job_test_1"


def test_cutoff_and_fixture_leakage_are_excluded() -> None:
    clean = build_analysis_result(job=_job(), fixture=_fixture(), history=_history(), sources=[])
    leaked = _history() + [
        {
            "id": "after_cutoff",
            "seasonId": "season_1",
            "scheduledAt": (CUTOFF + timedelta(days=1)).isoformat().replace("+00:00", "Z"),
            "homeTeamId": "team_home",
            "awayTeamId": "team_away",
            "homeScore": 9,
            "awayScore": 0,
        },
        {
            "id": "fixture_target",
            "seasonId": "season_1",
            "scheduledAt": (CUTOFF - timedelta(hours=1)).isoformat().replace("+00:00", "Z"),
            "homeTeamId": "team_home",
            "awayTeamId": "team_away",
            "homeScore": 8,
            "awayScore": 0,
        },
    ]
    tainted = build_analysis_result(job=_job(), fixture=_fixture(), history=leaked, sources=[])
    assert clean.expected_goals is not None and tainted.expected_goals is not None
    assert clean.expected_goals.home == tainted.expected_goals.home
    assert clean.expected_goals.away == tainted.expected_goals.away
    assert clean.features["historyMatches"] == tainted.features["historyMatches"]


def test_no_history_uses_league_fallback_and_low_quality() -> None:
    result = build_analysis_result(job=_job(), fixture=_fixture(), history=[], sources=[])
    assert result.data_quality.level.value == "LOW"
    assert result.expected_goals is not None
    assert abs(result.expected_goals.home - 1.35) < 1e-6
    assert abs(result.expected_goals.away - 1.15) < 1e-6
    assert "xg" in result.data_quality.missing_fields
    assert any("histórico previo al corte es reducido" in w for w in result.data_quality.warnings)
    assert validate_analysis_result(result) == []


def test_recency_weighting_prefers_recent_matches() -> None:
    records = list(
        reversed(
            [
                MatchRecord(
                    fixture_id=f"h{i}",
                    season_id="s",
                    scheduled_at=datetime(2024, 1, 1, tzinfo=UTC) + timedelta(days=i * 5),
                    home_team_id="home",
                    away_team_id="opp",
                    home_score=0 if i < 5 else 5,
                    away_score=0,
                )
                for i in range(10)
            ]
        )
    )
    # Orden cronológico: primero 5 empates 0-0 (antiguos) y luego 5 victorias 5-0 (recientes).
    chronological = sorted(records, key=lambda item: item.scheduled_at)
    sharp = predict_baseline(
        home_team_id="home",
        away_team_id="away",
        history=chronological,
        options=ModelOptions(
            window_size=10,
            simulations=100,
            seed=1,
            max_goals=10,
            prior_matches=0,
            recency_decay=0.5,
        ),
    )
    flat = predict_baseline(
        home_team_id="home",
        away_team_id="away",
        history=chronological,
        options=ModelOptions(
            window_size=10,
            simulations=100,
            seed=1,
            max_goals=10,
            prior_matches=0,
            recency_decay=1.0,
        ),
    )
    assert sharp.lambda_home > flat.lambda_home


def test_options_are_parsed_and_bounded() -> None:
    options = resolve_options({"windowSize": 1000, "simulations": 0, "seed": -5, "recencyDecay": 2})
    assert options.window_size == 50
    assert options.simulations == 100
    assert options.seed == 0
    assert options.recency_decay == 1.0
    try:
        resolve_options({"windowSize": "abc"})
    except ValueError as error:
        assert "windowSize" in str(error)
    else:
        raise AssertionError("Expected ValueError for non-numeric option")
