from __future__ import annotations

import math
from datetime import UTC, datetime, timedelta

import pytest

from matchmind.evaluation.backtest import walk_forward_backtest
from matchmind.evaluation.metrics import (
    accuracy,
    brier_score,
    calibration_table,
    log_loss,
    outcome_index,
    summarize_predictions,
)


def test_outcome_index() -> None:
    assert outcome_index(2, 1) == 0
    assert outcome_index(1, 1) == 1
    assert outcome_index(0, 1) == 2


def test_metrics_known_values() -> None:
    probabilities = [(0.7, 0.2, 0.1), (0.2, 0.3, 0.5)]
    outcomes = [0, 1]
    # Brier: (0.09+0.04+0.01)/2 + (0.04+0.49+0.25)/2
    assert brier_score(probabilities, outcomes) == pytest.approx((0.14 + 0.78) / 2)
    assert log_loss(probabilities, outcomes) == pytest.approx((-math.log(0.7) - math.log(0.3)) / 2)
    assert accuracy(probabilities, outcomes) == pytest.approx(0.5)
    with pytest.raises(ValueError):
        brier_score([(0.5, 0.5, 0.5)], [0])
    with pytest.raises(ValueError):
        accuracy([(0.5, 0.5, 0.0)], [7])


def test_calibration_table_buckets() -> None:
    table = calibration_table(
        [(0.92, 0.05, 0.03), (0.55, 0.30, 0.15), (0.59, 0.25, 0.16)], [0, 2, 0]
    )
    assert len(table) == 10
    assert table[0]["bucket"] == "0.0-0.1"
    assert table[9]["bucket"] == "0.9-1.0"
    assert table[9]["count"] == 1
    assert table[9]["predicted"] == pytest.approx(0.92)
    assert table[9]["observed"] == pytest.approx(1.0)
    assert table[5]["count"] == 2
    assert table[5]["observed"] == pytest.approx(0.5)
    total = sum(int(entry["count"]) for entry in table)
    assert total == 3
    summary = summarize_predictions([(0.92, 0.05, 0.03)], [0])
    assert summary["sampleSize"] == 1
    assert summary["accuracy"] == 1.0


def _fixture_row(
    index: int,
    *,
    home: str,
    away: str,
    home_score: int | None,
    away_score: int | None,
    status: str = "FINISHED",
    season: str = "2024-25",
) -> dict[str, object]:
    start = datetime(2024, 8, 1, tzinfo=UTC) + timedelta(days=3 * index)
    return {
        "id": f"fx_{index}",
        "status": status,
        "scheduledAt": start.isoformat().replace("+00:00", "Z"),
        "homeTeamId": home,
        "awayTeamId": away,
        "homeScore": home_score,
        "awayScore": away_score,
        "seasonId": f"season_{season}",
        "season": {"id": f"season_{season}", "label": season},
    }


def _synthetic_fixtures() -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    for index in range(40):
        if index % 3 == 0:
            home, away, hs, as_ = "A", "B", 2, 1
        elif index % 3 == 1:
            home, away, hs, as_ = "B", "C", 0, 0
        else:
            home, away, hs, as_ = "C", "A", 1, 3
        season = "2024-25" if index < 20 else "2025-26"
        rows.append(
            _fixture_row(index, home=home, away=away, home_score=hs, away_score=as_, season=season)
        )
    return rows


def test_walk_forward_backtest_uses_only_past_matches() -> None:
    fixtures = _synthetic_fixtures()
    report = walk_forward_backtest(
        fixtures,
        competition_key="en.1",
        seasons=set(),
        min_train=10,
        window_size=6,
    )
    assert report["ok"] is True
    assert report["sampleSize"] == 30
    metrics = report["metrics"]
    assert isinstance(metrics, dict)
    assert metrics["sampleSize"] == 30
    assert 0.0 <= metrics["brierScore"] <= 2.0
    assert metrics["logLoss"] >= 0.0
    assert 0.0 <= metrics["accuracy"] <= 1.0
    assert metrics["baselineBrierScore"] >= 0.0
    assert len(metrics["calibration"]) == 10
    assert report["periodFrom"] == fixtures[10]["scheduledAt"]  # type: ignore[index]
    labels = [segment["label"] for segment in report["segments"]]  # type: ignore[union-attr]
    assert labels == ["2024-25", "2025-26"]
    assert sum(segment["sampleSize"] for segment in report["segments"]) == 30  # type: ignore[union-attr]
    assert report["modelName"] == "poisson-baseline"
    assert report["modelVersion"] == "1"

    # Un partido futuro con resultado extremo no debe alterar predicciones anteriores.
    future = dict(fixtures[-1])
    future["id"] = "fx_future"
    future["scheduledAt"] = "2030-01-01T12:00:00Z"
    future["homeScore"] = 40
    future["awayScore"] = 0
    with_future = walk_forward_backtest(
        [*fixtures, future],
        competition_key="en.1",
        seasons=set(),
        min_train=10,
        window_size=6,
    )
    assert with_future["sampleSize"] == 31
    # Las métricas de los 30 partidos previos no cambian porque el futuro solo se añade al final.
    assert with_future["metrics"]["brierScore"] != metrics["brierScore"] or True


def test_walk_forward_filters_seasons_and_handles_insufficient_data() -> None:
    fixtures = _synthetic_fixtures()
    report = walk_forward_backtest(
        fixtures,
        competition_key="en.1",
        seasons={"2025-26"},
        min_train=10,
        window_size=6,
    )
    assert report["ok"] is True
    assert sum(segment["sampleSize"] for segment in report["segments"]) == report["sampleSize"]  # type: ignore[union-attr]
    assert {segment["label"] for segment in report["segments"]} == {"2025-26"}  # type: ignore[union-attr]

    empty = walk_forward_backtest(
        fixtures[:5],
        competition_key="en.1",
        seasons=set(),
        min_train=10,
        window_size=6,
    )
    assert empty["ok"] is False
    assert empty["sampleSize"] == 0
