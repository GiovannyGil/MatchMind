from __future__ import annotations

from matchmind.contracts.results import AnalysisResult
from matchmind.statistics.poisson import DEFAULT_LINES, derive_markets

TOLERANCE = 1e-5


def _close(a: float, b: float, tolerance: float = TOLERANCE) -> bool:
    return abs(a - b) <= tolerance


def validate_analysis_result(result: AnalysisResult) -> list[str]:
    """Validador determinista e independiente: recalcula mercados desde la matriz y compara."""
    errors: list[str] = []
    probabilities = result.probabilities
    total_1x2 = probabilities.home_win + probabilities.draw + probabilities.away_win
    if not _close(total_1x2, 1.0):
        errors.append(f"1X2 no suma 1 (suma {total_1x2:.6f}).")

    if result.score_matrix is None:
        errors.append("scoreMatrix es obligatorio.")
        return errors

    matrix_size = result.score_matrix.max_goals + 1
    matrix = [[0.0] * matrix_size for _ in range(matrix_size)]
    seen: set[tuple[int, int]] = set()
    for entry in result.score_matrix.entries:
        if entry.home >= matrix_size or entry.away >= matrix_size:
            errors.append(f"Marcador fuera de rango: {entry.home}-{entry.away}.")
            continue
        if (entry.home, entry.away) in seen:
            errors.append(f"Marcador duplicado: {entry.home}-{entry.away}.")
            continue
        seen.add((entry.home, entry.away))
        matrix[entry.home][entry.away] = entry.probability

    matrix_sum = sum(sum(row) for row in matrix)
    if not _close(matrix_sum, 1.0):
        errors.append(f"scoreMatrix no suma 1 (suma {matrix_sum:.6f}).")
        return errors

    derived = derive_markets(matrix, DEFAULT_LINES)
    if (
        not _close(derived.home_win, probabilities.home_win)
        or not _close(derived.draw, probabilities.draw)
        or not _close(derived.away_win, probabilities.away_win)
    ):
        errors.append("Las probabilidades 1X2 no son coherentes con la matriz de marcadores.")

    if result.markets is None:
        errors.append("markets es obligatorio.")
    else:
        by_line = {round(market.line, 4): market for market in result.markets.over_under}
        for line in DEFAULT_LINES:
            market = by_line.get(round(line, 4))
            if market is None:
                errors.append(f"Falta el mercado over/under {line}.")
                continue
            expected = derived.over_under[line]
            if not (
                _close(expected[0], market.over)
                and _close(expected[1], market.under)
                and _close(expected[2], market.push)
            ):
                errors.append(f"El mercado over/under {line} no es coherente con la matriz.")
            if not _close(market.over + market.under + market.push, 1.0):
                errors.append(f"El mercado over/under {line} no suma 1.")
        if not (
            _close(derived.btts_yes, result.markets.btts.yes)
            and _close(derived.btts_no, result.markets.btts.no)
        ):
            errors.append("El mercado BTTS no es coherente con la matriz.")
        if not _close(result.markets.btts.yes + result.markets.btts.no, 1.0):
            errors.append("El mercado BTTS no suma 1.")

    if result.expected_goals is not None:
        goal_expectation = result.expected_goals
        if goal_expectation.home < 0 or goal_expectation.away < 0:
            errors.append("expectedGoals no puede ser negativo.")
        if not _close(goal_expectation.home + goal_expectation.away, goal_expectation.total, 1e-4):
            errors.append("expectedGoals.total no coincide con home + away.")

    if result.monte_carlo is not None:
        mc = result.monte_carlo
        if mc.simulations < 1:
            errors.append("monteCarlo.simulations debe ser positivo.")
        if not _close(
            mc.probabilities.home_win + mc.probabilities.draw + mc.probabilities.away_win, 1.0
        ):
            errors.append("monteCarlo.probabilities 1X2 no suma 1.")

    return errors
