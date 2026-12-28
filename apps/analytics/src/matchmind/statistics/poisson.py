from __future__ import annotations

import math
import random
from dataclasses import dataclass

DEFAULT_LINES: tuple[float, ...] = (1.5, 2.5, 3.5)


def poisson_pmf(k: int, lam: float) -> float:
    if k < 0:
        return 0.0
    if lam < 0:
        raise ValueError("Poisson intensity must be non-negative")
    if lam == 0:
        return 1.0 if k == 0 else 0.0
    return math.exp(-lam) * (lam**k) / math.factorial(k)


def build_score_matrix(lam_home: float, lam_away: float, max_goals: int = 10) -> list[list[float]]:
    """Matriz de marcadores (max_goals+1)^2 truncada y renormalizada para sumar 1."""
    if max_goals < 1:
        raise ValueError("max_goals must be >= 1")
    if lam_home < 0 or lam_away < 0:
        raise ValueError("Lambdas must be non-negative")
    home = [poisson_pmf(k, lam_home) for k in range(max_goals + 1)]
    away = [poisson_pmf(k, lam_away) for k in range(max_goals + 1)]
    matrix = [[home[h] * away[a] for a in range(max_goals + 1)] for h in range(max_goals + 1)]
    total = sum(sum(row) for row in matrix)
    if total <= 0:
        raise ValueError("Score matrix has zero probability mass")
    for h in range(max_goals + 1):
        for a in range(max_goals + 1):
            matrix[h][a] /= total
    return matrix


@dataclass(frozen=True)
class MarketDerivation:
    home_win: float
    draw: float
    away_win: float
    over_under: dict[float, tuple[float, float, float]]
    btts_yes: float
    btts_no: float


def derive_markets(
    matrix: list[list[float]], lines: tuple[float, ...] = DEFAULT_LINES
) -> MarketDerivation:
    """Deriva 1X2, over/under y BTTS de una única matriz de marcadores.

    Para líneas medias (1.5, 2.5, 3.5) no existe push. Para líneas enteras, la
    masa con total igual a la línea se asigna a push y over+under+push = 1.
    """
    size = len(matrix)
    home_win = 0.0
    draw = 0.0
    away_win = 0.0
    btts_yes = 0.0
    buckets: dict[float, list[float]] = {line: [0.0, 0.0, 0.0] for line in lines}
    for h in range(size):
        for a in range(size):
            probability = matrix[h][a]
            if h > a:
                home_win += probability
            elif h == a:
                draw += probability
            else:
                away_win += probability
            if h >= 1 and a >= 1:
                btts_yes += probability
            total_goals = h + a
            for line in lines:
                if total_goals > line:
                    buckets[line][0] += probability
                elif total_goals < line:
                    buckets[line][1] += probability
                else:
                    buckets[line][2] += probability
    return MarketDerivation(
        home_win=home_win,
        draw=draw,
        away_win=away_win,
        over_under={line: (values[0], values[1], values[2]) for line, values in buckets.items()},
        btts_yes=btts_yes,
        btts_no=1.0 - btts_yes,
    )


def score_matrix_mean(matrix: list[list[float]]) -> tuple[float, float]:
    home = 0.0
    away = 0.0
    for h, row in enumerate(matrix):
        for a, probability in enumerate(row):
            home += h * probability
            away += a * probability
    return home, away


def sample_poisson(rng: random.Random, lam: float) -> int:
    """Muestreo Knuth; adecuado para las intensidades acotadas del modelo (<= 6)."""
    if lam <= 0:
        return 0
    threshold = math.exp(-lam)
    product = 1.0
    count = 0
    while True:
        count += 1
        product *= rng.random()
        if product <= threshold:
            return count - 1


@dataclass(frozen=True)
class MonteCarloOutput:
    simulations: int
    seed: int
    home_win: float
    draw: float
    away_win: float
    over_under: dict[float, tuple[float, float, float]]
    btts_yes: float
    btts_no: float


def simulate_monte_carlo(
    lam_home: float,
    lam_away: float,
    *,
    simulations: int = 5000,
    seed: int = 42,
    lines: tuple[float, ...] = DEFAULT_LINES,
) -> MonteCarloOutput:
    if simulations < 1:
        raise ValueError("simulations must be >= 1")
    rng = random.Random(seed)
    home_wins = 0
    draws = 0
    away_wins = 0
    btts_yes = 0
    over_counts: dict[float, list[int]] = {line: [0, 0, 0] for line in lines}
    for _ in range(simulations):
        home_goals = sample_poisson(rng, lam_home)
        away_goals = sample_poisson(rng, lam_away)
        if home_goals > away_goals:
            home_wins += 1
        elif home_goals == away_goals:
            draws += 1
        else:
            away_wins += 1
        if home_goals >= 1 and away_goals >= 1:
            btts_yes += 1
        total = home_goals + away_goals
        for line in lines:
            if total > line:
                over_counts[line][0] += 1
            elif total < line:
                over_counts[line][1] += 1
            else:
                over_counts[line][2] += 1
    return MonteCarloOutput(
        simulations=simulations,
        seed=seed,
        home_win=home_wins / simulations,
        draw=draws / simulations,
        away_win=away_wins / simulations,
        over_under={
            line: (
                counts[0] / simulations,
                counts[1] / simulations,
                counts[2] / simulations,
            )
            for line, counts in over_counts.items()
        },
        btts_yes=btts_yes / simulations,
        btts_no=(simulations - btts_yes) / simulations,
    )
