from __future__ import annotations

import argparse
import json
from datetime import datetime
from typing import Any

from matchmind.api_client import ApiClient, ApiClientError
from matchmind.evaluation.metrics import (
    ProbabilityRow,
    accuracy,
    brier_score,
    log_loss,
    outcome_index,
    summarize_predictions,
)
from matchmind.statistics.model import (
    MODEL_LABEL,
    MODEL_NAME,
    MODEL_VERSION,
    MatchRecord,
    ModelOptions,
    parse_match_record,
    predict_baseline,
)
from matchmind.statistics.poisson import DEFAULT_LINES, derive_markets

BASE_MODEL_TYPE = "statistical"
DATASET_REF = "OpenFootball football.json (CC0-1.0)"


def _print_json(data: Any) -> None:
    print(json.dumps(data, ensure_ascii=False, indent=2, default=str))


def _fetch_all(api: ApiClient, path: str, params: dict[str, Any] | None = None) -> list[Any]:
    items: list[Any] = []
    page = 1
    while True:
        query = dict(params or {})
        query.update({"page": page, "pageSize": 100})
        response = api.get(path, params=query)
        if not isinstance(response, dict):
            break
        batch = response.get("items", [])
        if not isinstance(batch, list):
            break
        items.extend(batch)
        total = int(response.get("total", 0))
        if not batch or page * 100 >= total:
            break
        page += 1
    return items


def _resolve_competition_id(api: ApiClient, competition_key: str) -> str | None:
    for competition in _fetch_all(api, "competitions"):
        if not isinstance(competition, dict):
            continue
        external_ids = competition.get("externalIds")
        if isinstance(external_ids, list) and competition_key in external_ids:
            competition_id = competition.get("id")
            if isinstance(competition_id, str):
                return competition_id
    return None


def _parse_seasons(value: str | None) -> set[str]:
    if not value:
        return set()
    return {item.strip() for item in value.split(",") if item.strip()}


def walk_forward_backtest(
    fixtures: list[dict[str, Any]],
    *,
    competition_key: str,
    seasons: set[str],
    min_train: int,
    window_size: int,
    recency_decay: float = 0.9,
    prior_matches: float = 5.0,
    max_goals: int = 10,
) -> dict[str, Any]:
    """Backtest cronológico: cada partido se predice solo con finalizados anteriores a su hora."""
    records: list[MatchRecord] = []
    season_labels: dict[str, str] = {}
    for row in fixtures:
        if not isinstance(row, dict) or row.get("status") != "FINISHED":
            continue
        season = row.get("season")
        label = season.get("label") if isinstance(season, dict) else None
        if not isinstance(label, str):
            label = ""
        if seasons and label not in seasons:
            continue
        record = parse_match_record(row)
        if record is None:
            continue
        records.append(record)
        season_labels[record.fixture_id] = label
    records.sort(key=lambda item: (item.scheduled_at, item.fixture_id))

    options = ModelOptions(
        window_size=window_size,
        simulations=100,
        seed=42,
        max_goals=max_goals,
        prior_matches=prior_matches,
        recency_decay=recency_decay,
    )

    model_probs: list[ProbabilityRow] = []
    baseline_probs: list[ProbabilityRow] = []
    outcomes: list[int] = []
    sample_seasons: list[str] = []
    evaluated_dates: list[datetime] = []

    for index, current in enumerate(records):
        train = [record for record in records[:index] if record.scheduled_at < current.scheduled_at]
        if len(train) < min_train:
            continue
        prediction = predict_baseline(
            home_team_id=current.home_team_id,
            away_team_id=current.away_team_id,
            history=train,
            options=options,
        )
        derived = derive_markets(prediction.matrix, DEFAULT_LINES)
        if abs(derived.home_win + derived.draw + derived.away_win - 1.0) > 1e-6:
            raise ValueError("derived 1X2 probabilities do not sum to 1")
        model_probs.append((derived.home_win, derived.draw, derived.away_win))

        counts = [0, 0, 0]
        for record in train:
            counts[outcome_index(record.home_score, record.away_score)] += 1
        total = len(train)
        baseline_probs.append((counts[0] / total, counts[1] / total, counts[2] / total))

        outcomes.append(outcome_index(current.home_score, current.away_score))
        sample_seasons.append(season_labels.get(current.fixture_id, ""))
        evaluated_dates.append(current.scheduled_at)

    sample_size = len(outcomes)
    if sample_size == 0:
        return {
            "ok": False,
            "message": (
                "No hay suficientes partidos finalizados para evaluar: "
                f"se requieren al menos {min_train} de entrenamiento previo."
            ),
            "sampleSize": 0,
        }

    model_metrics = summarize_predictions(model_probs, outcomes)
    baseline_metrics = summarize_predictions(baseline_probs, outcomes)
    metrics: dict[str, Any] = {
        "sampleSize": sample_size,
        "brierScore": model_metrics["brierScore"],
        "logLoss": model_metrics["logLoss"],
        "accuracy": model_metrics["accuracy"],
        "baselineBrierScore": baseline_metrics["brierScore"],
        "baselineLogLoss": baseline_metrics["logLoss"],
        "baselineAccuracy": baseline_metrics["accuracy"],
        "calibration": model_metrics["calibration"],
    }

    # Segmentos por temporada (solo temporadas con muestra).
    segments: list[dict[str, Any]] = []
    for label in sorted(set(sample_seasons)):
        positions = [index for index, value in enumerate(sample_seasons) if value == label]
        segment_model = [model_probs[index] for index in positions]
        segment_outcomes = [outcomes[index] for index in positions]
        segments.append(
            {
                "label": label or "sin-temporada",
                "sampleSize": len(segment_outcomes),
                "brierScore": round(brier_score(segment_model, segment_outcomes), 6),
                "logLoss": round(log_loss(segment_model, segment_outcomes), 6),
                "accuracy": round(accuracy(segment_model, segment_outcomes), 6),
            }
        )

    return {
        "ok": True,
        "name": f"walk-forward-{competition_key}-{MODEL_LABEL}",
        "competitionKey": competition_key,
        "modelName": MODEL_NAME,
        "modelVersion": MODEL_VERSION,
        "modelType": BASE_MODEL_TYPE,
        "parameters": {
            "competition": competition_key,
            "seasons": sorted(seasons) if seasons else None,
            "minTrain": min_train,
            "windowSize": window_size,
            "recencyDecay": recency_decay,
            "priorMatches": prior_matches,
            "maxGoals": max_goals,
            "baseline": "empirical-base-rate",
            "validation": "walk-forward chronological",
        },
        "metrics": metrics,
        "segments": segments,
        "sampleSize": sample_size,
        "datasetRef": DATASET_REF,
        "periodFrom": min(evaluated_dates).isoformat().replace("+00:00", "Z"),
        "periodTo": max(evaluated_dates).isoformat().replace("+00:00", "Z"),
    }


def run_backtest_cli(args: argparse.Namespace) -> int:
    season_set = _parse_seasons(args.seasons)
    try:
        with ApiClient() as api:
            competition_id = _resolve_competition_id(api, args.competition)
            if competition_id is None:
                _print_json(
                    {
                        "ok": False,
                        "code": "COMPETITION_NOT_FOUND",
                        "message": (
                            f"No existe la competición {args.competition} en los datos importados. "
                            "Importa primero con el Data Center o el CLI ingest."
                        ),
                    }
                )
                return 1
            fixtures = _fetch_all(
                api, "fixtures", {"competitionId": competition_id, "order": "asc"}
            )
            report = walk_forward_backtest(
                fixtures,
                competition_key=args.competition,
                seasons=season_set,
                min_train=max(1, int(args.min_train)),
                window_size=max(2, int(args.window)),
            )
            if not report.get("ok"):
                _print_json(report)
                return 1
            if args.upload:
                saved = api.post("internal/evaluations", json_body=report, internal=True)
                if isinstance(saved, dict) and isinstance(saved.get("id"), str):
                    report["evaluationId"] = saved["id"]
                report["uploaded"] = True
            else:
                report["uploaded"] = False
            _print_json(report)
            return 0
    except ApiClientError as error:
        _print_json({"ok": False, "code": error.code, "message": error.message})
        return 1
