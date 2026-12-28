from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from matchmind.contracts.jobs import JobStatus
from matchmind.contracts.results import (
    AnalysisResult,
    BttsMarket,
    DataQuality,
    DataQualityLevel,
    DerivedMarkets,
    ExpectedGoals,
    MonteCarloSummary,
    OverUnderMarket,
    ProbabilityDistribution,
    Scoreline,
    ScoreMatrix,
    SourceRef,
)
from matchmind.statistics.poisson import (
    DEFAULT_LINES,
    build_score_matrix,
    derive_markets,
    score_matrix_mean,
    simulate_monte_carlo,
)

MODEL_NAME = "poisson-baseline"
MODEL_VERSION = "1"
MODEL_LABEL = f"{MODEL_NAME}-{MODEL_VERSION}"
FEATURE_SET_VERSION = "1"

LEAGUE_HOME_FALLBACK = 1.35
LEAGUE_AWAY_FALLBACK = 1.15
MIN_LAMBDA = 0.05
MAX_LAMBDA = 6.0

MISSING_FIELDS = ["xg", "shots", "possession", "lineups", "injuries", "suspensions", "odds"]

DEFAULT_OPTIONS: dict[str, float] = {
    "windowSize": 10,
    "simulations": 5000,
    "seed": 42,
    "maxGoals": 10,
    "priorMatches": 5,
    "recencyDecay": 0.9,
}


def parse_aware_datetime(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return None
    return parsed.astimezone(UTC)


@dataclass(frozen=True)
class MatchRecord:
    fixture_id: str
    season_id: str
    scheduled_at: datetime
    home_team_id: str
    away_team_id: str
    home_score: int
    away_score: int


@dataclass(frozen=True)
class WindowStats:
    matches: int
    weight_sum: float
    goals_for_avg: float | None
    goals_against_avg: float | None


@dataclass(frozen=True)
class ModelOptions:
    window_size: int
    simulations: int
    seed: int
    max_goals: int
    prior_matches: float
    recency_decay: float


@dataclass(frozen=True)
class BaselinePrediction:
    lambda_home: float
    lambda_away: float
    matrix: list[list[float]]
    features: dict[str, Any]
    data_quality: DataQuality
    limitations: list[str]


def parse_match_record(row: dict[str, Any]) -> MatchRecord | None:
    scheduled = parse_aware_datetime(row.get("scheduledAt"))
    if scheduled is None:
        return None
    fixture_id = row.get("id")
    season_id = row.get("seasonId")
    home_team_id = row.get("homeTeamId")
    away_team_id = row.get("awayTeamId")
    home_score = row.get("homeScore")
    away_score = row.get("awayScore")
    if not all(
        isinstance(value, str) and value for value in (fixture_id, home_team_id, away_team_id)
    ):
        return None
    if not isinstance(home_score, int) or not isinstance(away_score, int):
        return None
    if home_score < 0 or away_score < 0:
        return None
    return MatchRecord(
        fixture_id=str(fixture_id),
        season_id=str(season_id) if isinstance(season_id, str) else "",
        scheduled_at=scheduled,
        home_team_id=str(home_team_id),
        away_team_id=str(away_team_id),
        home_score=home_score,
        away_score=away_score,
    )


def filter_history(
    history: list[dict[str, Any]],
    *,
    cutoff: datetime,
    exclude_fixture_id: str | None = None,
) -> list[MatchRecord]:
    """Solo partidos finalizados estrictamente anteriores al corte (sin fuga de información)."""
    records: list[MatchRecord] = []
    for row in history:
        record = parse_match_record(row)
        if record is None:
            continue
        if record.scheduled_at >= cutoff:
            continue
        if exclude_fixture_id is not None and record.fixture_id == exclude_fixture_id:
            continue
        records.append(record)
    records.sort(key=lambda item: (item.scheduled_at, item.fixture_id))
    return records


def resolve_options(raw: Any) -> ModelOptions:
    source = raw if isinstance(raw, dict) else {}
    window_size = _int_option(source, "windowSize", 10, 2, 50)
    simulations = _int_option(source, "simulations", 5000, 100, 50_000)
    seed = _int_option(source, "seed", 42, 0, 1_000_000_000)
    max_goals = _int_option(source, "maxGoals", 10, 5, 20)
    prior = _float_option(source, "priorMatches", 5.0, 0.0, 20.0)
    decay = _float_option(source, "recencyDecay", 0.9, 0.5, 1.0)
    return ModelOptions(
        window_size=window_size,
        simulations=simulations,
        seed=seed,
        max_goals=max_goals,
        prior_matches=prior,
        recency_decay=decay,
    )


def _int_option(source: dict[str, Any], key: str, default: int, low: int, high: int) -> int:
    value = source.get(key, default)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"La opción {key} debe ser numérica.")
    return max(low, min(high, int(round(value))))


def _float_option(
    source: dict[str, Any], key: str, default: float, low: float, high: float
) -> float:
    value = source.get(key, default)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"La opción {key} debe ser numérica.")
    return max(low, min(high, float(value)))


def _recency_weights(count: int, decay: float) -> list[float]:
    # Las filas llegan ordenadas de más antigua a más reciente: la última pesa 1.
    return [decay ** (count - 1 - index) for index in range(count)]


def _venue_window(
    records: list[MatchRecord],
    team_id: str,
    venue: str,
    window_size: int,
    decay: float,
) -> WindowStats:
    selected = [
        record
        for record in records
        if (record.home_team_id if venue == "home" else record.away_team_id) == team_id
    ]
    selected = selected[-window_size:]
    if not selected:
        return WindowStats(matches=0, weight_sum=0.0, goals_for_avg=None, goals_against_avg=None)
    weights = _recency_weights(len(selected), decay)
    weight_sum = sum(weights)
    goals_for = 0.0
    goals_against = 0.0
    for weight, record in zip(weights, selected, strict=True):
        if venue == "home":
            goals_for += weight * record.home_score
            goals_against += weight * record.away_score
        else:
            goals_for += weight * record.away_score
            goals_against += weight * record.home_score
    return WindowStats(
        matches=len(selected),
        weight_sum=weight_sum,
        goals_for_avg=goals_for / weight_sum,
        goals_against_avg=goals_against / weight_sum,
    )


def _recent_points_per_match(
    records: list[MatchRecord], team_id: str, window_size: int
) -> float | None:
    selected = [
        record
        for record in records
        if record.home_team_id == team_id or record.away_team_id == team_id
    ][-window_size:]
    if not selected:
        return None
    points = 0
    for record in selected:
        if record.home_team_id == team_id:
            goals_for, goals_against = record.home_score, record.away_score
        else:
            goals_for, goals_against = record.away_score, record.home_score
        if goals_for > goals_against:
            points += 3
        elif goals_for == goals_against:
            points += 1
    return points / len(selected)


def _shrink(average: float | None, weight_sum: float, prior: float, fallback: float) -> float:
    if average is None or weight_sum <= 0:
        return fallback
    if prior <= 0:
        return average
    return (weight_sum * average + prior * fallback) / (weight_sum + prior)


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def predict_baseline(
    *,
    home_team_id: str,
    away_team_id: str,
    history: list[MatchRecord],
    options: ModelOptions,
) -> BaselinePrediction:
    """Estima intensidades de gol con forma local/visitante ponderada y contracción a la liga."""
    league_matches = len(history)
    if league_matches > 0:
        league_home = sum(record.home_score for record in history) / league_matches
        league_away = sum(record.away_score for record in history) / league_matches
        # Evita divisiones por cero en ligas extremadamente cerradas.
        league_home = max(0.1, league_home)
        league_away = max(0.1, league_away)
    else:
        league_home = LEAGUE_HOME_FALLBACK
        league_away = LEAGUE_AWAY_FALLBACK

    home_window = _venue_window(
        history, home_team_id, "home", options.window_size, options.recency_decay
    )
    away_window = _venue_window(
        history, away_team_id, "away", options.window_size, options.recency_decay
    )
    home_total = sum(1 for record in history if record.home_team_id == home_team_id)
    away_total = sum(1 for record in history if record.away_team_id == away_team_id)

    home_attack = _shrink(
        home_window.goals_for_avg, home_window.weight_sum, options.prior_matches, league_home
    )
    home_defense = _shrink(
        home_window.goals_against_avg, home_window.weight_sum, options.prior_matches, league_away
    )
    away_attack = _shrink(
        away_window.goals_for_avg, away_window.weight_sum, options.prior_matches, league_away
    )
    away_defense = _shrink(
        away_window.goals_against_avg, away_window.weight_sum, options.prior_matches, league_home
    )

    lambda_home = _clamp(home_attack * away_defense / league_home, MIN_LAMBDA, MAX_LAMBDA)
    lambda_away = _clamp(away_attack * home_defense / league_away, MIN_LAMBDA, MAX_LAMBDA)
    matrix = build_score_matrix(lambda_home, lambda_away, options.max_goals)

    home_points = _recent_points_per_match(history, home_team_id, options.window_size)
    away_points = _recent_points_per_match(history, away_team_id, options.window_size)

    features: dict[str, Any] = {
        "windowSize": options.window_size,
        "recencyDecay": options.recency_decay,
        "priorMatches": options.prior_matches,
        "maxGoals": options.max_goals,
        "historyMatches": league_matches,
        "homeTeamMatches": home_total,
        "awayTeamMatches": away_total,
        "homeWindowMatches": home_window.matches,
        "awayWindowMatches": away_window.matches,
        "leagueHomeGoalsPerMatch": round(league_home, 4),
        "leagueAwayGoalsPerMatch": round(league_away, 4),
        "homeAttackRate": round(home_attack, 4),
        "homeDefenseRate": round(home_defense, 4),
        "awayAttackRate": round(away_attack, 4),
        "awayDefenseRate": round(away_defense, 4),
        "lambdaHome": round(lambda_home, 4),
        "lambdaAway": round(lambda_away, 4),
        "homeRecentPointsPerMatch": None if home_points is None else round(home_points, 4),
        "awayRecentPointsPerMatch": None if away_points is None else round(away_points, 4),
    }

    missing_fields = list(MISSING_FIELDS)
    warnings: list[str] = []
    if home_window.matches == 0:
        missing_fields.append("home_recent_home_matches")
        warnings.append("El equipo local no tiene partidos previos como local antes del corte.")
    if away_window.matches == 0:
        missing_fields.append("away_recent_away_matches")
        warnings.append(
            "El equipo visitante no tiene partidos previos como visitante antes del corte."
        )
    if league_matches < 10:
        warnings.append(
            f"El histórico previo al corte es reducido ({league_matches} partidos); "
            "se aplica contracción fuerte a la media de liga."
        )

    if league_matches >= 50 and home_window.matches >= 5 and away_window.matches >= 5:
        level = DataQualityLevel.HIGH
    elif league_matches >= 10 and home_window.matches >= 1 and away_window.matches >= 1:
        level = DataQualityLevel.MEDIUM
    else:
        level = DataQualityLevel.LOW

    limitations = [
        "El modelo solo utiliza goles y resultados históricos disponibles antes del corte.",
        "No incorpora xG, tiros, posesión, alineaciones, lesiones, sanciones ni cuotas.",
        "Las probabilidades son estimaciones basadas en un baseline Poisson "
        "y no constituyen certezas.",
        "Sin cuotas de mercado no se calcula valor esperado ni recomendaciones de apuesta.",
    ]
    if home_window.matches < options.window_size or away_window.matches < options.window_size:
        limitations.append(
            "La ventana de forma local/visitante está incompleta; "
            "las tasas se contraen hacia la media de liga."
        )

    data_quality = DataQuality(
        level=level,
        missing_fields=missing_fields,
        warnings=warnings,
    )
    return BaselinePrediction(
        lambda_home=lambda_home,
        lambda_away=lambda_away,
        matrix=matrix,
        features=features,
        data_quality=data_quality,
        limitations=limitations,
    )


def _over_under_models(
    values: dict[float, tuple[float, float, float]],
) -> list[OverUnderMarket]:
    return [
        OverUnderMarket(
            line=line,
            over=_clamp(over, 0.0, 1.0),
            under=_clamp(under, 0.0, 1.0),
            push=_clamp(push, 0.0, 1.0),
        )
        for line, (over, under, push) in values.items()
    ]


def build_analysis_result(
    *,
    job: dict[str, Any],
    fixture: dict[str, Any],
    history: list[dict[str, Any]],
    sources: list[dict[str, Any]],
    now: datetime | None = None,
) -> AnalysisResult:
    """Construye y valida el resultado estadístico completo a partir del dataset reclamado."""
    generated_at = (now or datetime.now(UTC)).astimezone(UTC)
    job_id = job.get("id")
    if not isinstance(job_id, str) or not job_id:
        raise ValueError("El trabajo reclamado no tiene id.")
    cutoff = parse_aware_datetime(job.get("predictionCutoff")) or parse_aware_datetime(
        fixture.get("scheduledAt")
    )
    if cutoff is None:
        raise ValueError("El trabajo no tiene fecha de corte válida.")

    fixture_id = fixture.get("id")
    home_team = fixture.get("homeTeam")
    away_team = fixture.get("awayTeam")
    if (
        not isinstance(fixture_id, str)
        or not isinstance(home_team, dict)
        or not isinstance(away_team, dict)
        or not isinstance(home_team.get("id"), str)
        or not isinstance(away_team.get("id"), str)
    ):
        raise ValueError("El partido reclamado no tiene identificadores de equipo válidos.")
    home_team_id = str(home_team["id"])
    away_team_id = str(away_team["id"])
    if home_team_id == away_team_id:
        raise ValueError("El partido tiene el mismo equipo como local y visitante.")

    options = resolve_options(job.get("options"))
    records = filter_history(history, cutoff=cutoff, exclude_fixture_id=fixture_id)
    prediction = predict_baseline(
        home_team_id=home_team_id,
        away_team_id=away_team_id,
        history=records,
        options=options,
    )

    derived = derive_markets(prediction.matrix, DEFAULT_LINES)
    probabilities = ProbabilityDistribution(
        home_win=derived.home_win,
        draw=derived.draw,
        away_win=derived.away_win,
    )
    matrix_entries = [
        Scoreline(home=home_goals, away=away_goals, probability=probability)
        for home_goals, row in enumerate(prediction.matrix)
        for away_goals, probability in enumerate(row)
    ]
    score_matrix = ScoreMatrix(
        max_goals=options.max_goals,
        normalization="truncated_renormalized",
        entries=matrix_entries,
    )
    markets = DerivedMarkets(
        over_under=_over_under_models(derived.over_under),
        btts=BttsMarket(yes=derived.btts_yes, no=derived.btts_no),
    )
    expected_goals = ExpectedGoals(
        home=prediction.lambda_home,
        away=prediction.lambda_away,
        total=prediction.lambda_home + prediction.lambda_away,
    )

    simulation = simulate_monte_carlo(
        prediction.lambda_home,
        prediction.lambda_away,
        simulations=options.simulations,
        seed=options.seed,
        lines=DEFAULT_LINES,
    )
    monte_carlo = MonteCarloSummary(
        simulations=simulation.simulations,
        seed=simulation.seed,
        probabilities=ProbabilityDistribution(
            home_win=simulation.home_win,
            draw=simulation.draw,
            away_win=simulation.away_win,
        ),
        over_under=_over_under_models(simulation.over_under),
        btts=BttsMarket(yes=simulation.btts_yes, no=simulation.btts_no),
    )

    mean_home, mean_away = score_matrix_mean(prediction.matrix)
    features = dict(prediction.features)
    features["matrixMeanHome"] = round(mean_home, 4)
    features["matrixMeanAway"] = round(mean_away, 4)

    parsed_sources: list[SourceRef] = []
    for source in sources:
        if not isinstance(source, dict):
            continue
        provider_key = source.get("providerKey")
        name = source.get("name")
        if not isinstance(provider_key, str) or not provider_key:
            continue
        if not isinstance(name, str) or not name:
            continue
        url = source.get("url") if isinstance(source.get("url"), str) else None
        license_name = source.get("license") if isinstance(source.get("license"), str) else None
        parsed_sources.append(
            SourceRef(
                provider_key=provider_key,
                name=name,
                url=url,
                license=license_name,
                retrieved_at=parse_aware_datetime(source.get("retrievedAt")),
            )
        )

    return AnalysisResult(
        job_id=job_id,
        status=JobStatus.SUCCEEDED,
        model_version=MODEL_LABEL,
        generated_at=generated_at,
        cutoff_at=cutoff,
        data_quality=prediction.data_quality,
        probabilities=probabilities,
        expected_goals=expected_goals,
        score_matrix=score_matrix,
        markets=markets,
        monte_carlo=monte_carlo,
        features=features,
        sources=parsed_sources,
        limitations=prediction.limitations,
        metadata={
            "modelVersion": MODEL_LABEL,
            "featureSetVersion": FEATURE_SET_VERSION,
            "algorithm": "poisson-baseline",
            "simulations": str(options.simulations),
            "seed": str(options.seed),
            "engine": "matchmind-analytics",
        },
    )
