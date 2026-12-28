from __future__ import annotations

import math
from collections.abc import Sequence

ProbabilityRow = tuple[float, float, float]


def outcome_index(home_goals: int, away_goals: int) -> int:
    """0 = victoria local, 1 = empate, 2 = victoria visitante."""
    if home_goals > away_goals:
        return 0
    if home_goals == away_goals:
        return 1
    return 2


def _validate(probabilities: Sequence[ProbabilityRow], outcomes: Sequence[int]) -> None:
    if len(probabilities) != len(outcomes):
        raise ValueError("probabilities and outcomes must have the same length")
    for row in probabilities:
        if len(row) != 3:
            raise ValueError("each probability row must have 3 values")
        if any(not math.isfinite(value) or value < 0 for value in row):
            raise ValueError("probabilities must be finite and non-negative")
        if abs(sum(row) - 1.0) > 1e-6:
            raise ValueError("probability rows must sum to 1")
    for outcome in outcomes:
        if outcome not in (0, 1, 2):
            raise ValueError("outcome must be 0, 1 or 2")


def brier_score(probabilities: Sequence[ProbabilityRow], outcomes: Sequence[int]) -> float:
    """Brier multiclass: media de sum_k (p_k - o_k)^2."""
    _validate(probabilities, outcomes)
    if not probabilities:
        raise ValueError("at least one sample is required")
    total = 0.0
    for row, outcome in zip(probabilities, outcomes, strict=True):
        for index, probability in enumerate(row):
            expected = 1.0 if index == outcome else 0.0
            total += (probability - expected) ** 2
    return total / len(probabilities)


def log_loss(
    probabilities: Sequence[ProbabilityRow], outcomes: Sequence[int], *, epsilon: float = 1e-15
) -> float:
    _validate(probabilities, outcomes)
    if not probabilities:
        raise ValueError("at least one sample is required")
    total = 0.0
    for row, outcome in zip(probabilities, outcomes, strict=True):
        total += -math.log(max(epsilon, row[outcome]))
    return total / len(probabilities)


def accuracy(probabilities: Sequence[ProbabilityRow], outcomes: Sequence[int]) -> float:
    _validate(probabilities, outcomes)
    if not probabilities:
        raise ValueError("at least one sample is required")
    hits = 0
    for row, outcome in zip(probabilities, outcomes, strict=True):
        predicted = max(range(3), key=lambda index: row[index])
        if predicted == outcome:
            hits += 1
    return hits / len(probabilities)


def calibration_table(
    probabilities: Sequence[ProbabilityRow], outcomes: Sequence[int], *, buckets: int = 10
) -> list[dict[str, float | int | str]]:
    """Calibración de confianza: probabilidad de la clase más probable vs acierto empírico."""
    _validate(probabilities, outcomes)
    if buckets < 1:
        raise ValueError("buckets must be >= 1")
    counts = [0] * buckets
    predicted_sum = [0.0] * buckets
    observed_sum = [0.0] * buckets
    for row, outcome in zip(probabilities, outcomes, strict=True):
        predicted = max(range(3), key=lambda index: row[index])
        confidence = row[predicted]
        bucket_index = min(int(confidence * buckets), buckets - 1)
        counts[bucket_index] += 1
        predicted_sum[bucket_index] += confidence
        observed_sum[bucket_index] += 1.0 if predicted == outcome else 0.0
    table: list[dict[str, float | int | str]] = []
    for index in range(buckets):
        low = index / buckets
        high = (index + 1) / buckets
        count = counts[index]
        table.append(
            {
                "bucket": f"{low:.1f}-{high:.1f}",
                "count": count,
                "predicted": round(predicted_sum[index] / count, 6) if count else 0.0,
                "observed": round(observed_sum[index] / count, 6) if count else 0.0,
            }
        )
    return table


def summarize_predictions(
    probabilities: Sequence[ProbabilityRow], outcomes: Sequence[int]
) -> dict[str, object]:
    return {
        "sampleSize": len(outcomes),
        "brierScore": round(brier_score(probabilities, outcomes), 6),
        "logLoss": round(log_loss(probabilities, outcomes), 6),
        "accuracy": round(accuracy(probabilities, outcomes), 6),
        "calibration": calibration_table(probabilities, outcomes),
    }
