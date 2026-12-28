from __future__ import annotations

import math

import pytest

from matchmind.statistics.poisson import (
    DEFAULT_LINES,
    build_score_matrix,
    derive_markets,
    poisson_pmf,
    sample_poisson,
    score_matrix_mean,
    simulate_monte_carlo,
)


def test_poisson_pmf_sums_and_zero_intensity() -> None:
    assert poisson_pmf(0, 1.4) == pytest.approx(math.exp(-1.4))
    assert poisson_pmf(0, 0.0) == 1.0
    assert poisson_pmf(2, 0.0) == 0.0
    total = sum(poisson_pmf(k, 1.7) for k in range(25))
    assert total == pytest.approx(1.0, abs=1e-9)
    assert poisson_pmf(-1, 1.0) == 0.0
    with pytest.raises(ValueError):
        poisson_pmf(1, -0.5)


def test_score_matrix_is_normalized_and_mean_matches_lambdas() -> None:
    matrix = build_score_matrix(1.8, 0.9, max_goals=12)
    assert len(matrix) == 13
    assert all(len(row) == 13 for row in matrix)
    assert sum(sum(row) for row in matrix) == pytest.approx(1.0, abs=1e-12)
    mean_home, mean_away = score_matrix_mean(matrix)
    assert mean_home == pytest.approx(1.8, abs=1e-3)
    assert mean_away == pytest.approx(0.9, abs=1e-3)
    with pytest.raises(ValueError):
        build_score_matrix(1.0, 1.0, max_goals=0)


def test_derived_markets_are_coherent_with_matrix() -> None:
    matrix = build_score_matrix(1.6, 1.1, max_goals=12)
    derived = derive_markets(matrix, (1.5, 2.0, 2.5))
    assert derived.home_win + derived.draw + derived.away_win == pytest.approx(1.0, abs=1e-12)
    assert derived.btts_yes + derived.btts_no == pytest.approx(1.0, abs=1e-12)
    for line in (1.5, 2.0, 2.5):
        over, under, push = derived.over_under[line]
        assert over + under + push == pytest.approx(1.0, abs=1e-12)
    # La línea entera 2.0 tiene masa de push (empate a 2 goles totales).
    assert derived.over_under[2.0][2] > 0
    assert derived.over_under[1.5][2] == 0.0
    assert derived.btts_yes == pytest.approx(
        sum(matrix[h][a] for h in range(1, len(matrix)) for a in range(1, len(matrix)))
    )


def test_monte_carlo_is_reproducible_and_converges() -> None:
    first = simulate_monte_carlo(1.5, 1.0, simulations=8000, seed=7, lines=DEFAULT_LINES)
    second = simulate_monte_carlo(1.5, 1.0, simulations=8000, seed=7, lines=DEFAULT_LINES)
    assert first == second
    assert first.home_win + first.draw + first.away_win == pytest.approx(1.0)
    assert first.btts_yes + first.btts_no == pytest.approx(1.0)
    matrix = build_score_matrix(1.5, 1.0, max_goals=12)
    exact = derive_markets(matrix, DEFAULT_LINES)
    assert first.home_win == pytest.approx(exact.home_win, abs=0.03)
    assert first.draw == pytest.approx(exact.draw, abs=0.03)
    assert first.away_win == pytest.approx(exact.away_win, abs=0.03)
    for line in DEFAULT_LINES:
        over, under, _ = first.over_under[line]
        assert over == pytest.approx(exact.over_under[line][0], abs=0.03)
        assert under == pytest.approx(exact.over_under[line][1], abs=0.03)


def test_sample_poisson_bounds() -> None:
    import random

    rng = random.Random(123)
    samples = [sample_poisson(rng, 1.2) for _ in range(500)]
    assert all(value >= 0 for value in samples)
    assert sum(samples) / len(samples) == pytest.approx(1.2, abs=0.2)
    assert sample_poisson(random.Random(1), 0.0) == 0
