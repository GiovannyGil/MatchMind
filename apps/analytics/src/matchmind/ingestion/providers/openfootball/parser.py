from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, time

from matchmind.ingestion.contracts import IngestIssue

_TIME_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


class ParseError(Exception):
    """El archivo no tiene la estructura mínima esperada."""


@dataclass(frozen=True)
class ParsedMatch:
    round: str | None
    match_date: date
    match_time: time | None
    team1: str
    team2: str
    home_score: int | None
    away_score: int | None
    home_half_score: int | None = None
    away_half_score: int | None = None
    raw_index: int = 0

    @property
    def scheduled_at(self) -> datetime:
        if self.match_time is not None:
            return datetime.combine(self.match_date, self.match_time, tzinfo=UTC)
        return datetime.combine(self.match_date, time(0, 0), tzinfo=UTC)

    @property
    def has_full_time_score(self) -> bool:
        return self.home_score is not None and self.away_score is not None


@dataclass
class ParsedFile:
    name: str
    matches: list[ParsedMatch] = field(default_factory=list)
    issues: list[IngestIssue] = field(default_factory=list)


def _as_goal_pair(value: object) -> tuple[int, int] | None:
    """Acepta [local, visitante] o {"ft": [...]} y rechaza valores no enteros."""
    if not isinstance(value, list) or len(value) != 2:
        return None
    home, away = value
    if isinstance(home, bool) or isinstance(away, bool):
        return None
    if not isinstance(home, int) or not isinstance(away, int):
        return None
    return home, away


def _parse_score(value: object) -> tuple[tuple[int, int] | None, tuple[int, int] | None]:
    """Devuelve (marcador_final, marcador_descanso).

    football.json usa normalmente {"ft": [a, b], "ht": [c, d]}, pero en algunos
    archivos el marcador final 0-0 aparece como lista directa [0, 0].
    """
    if value is None:
        return None, None
    if isinstance(value, list):
        return _as_goal_pair(value), None
    if isinstance(value, dict):
        full = _as_goal_pair(value.get("ft"))
        half = _as_goal_pair(value.get("ht"))
        return full, half
    return None, None


def _parse_time(value: object) -> tuple[time | None, str | None]:
    if value is None:
        return None, None
    if not isinstance(value, str):
        return None, "invalid_time_type"
    candidate = value.strip()
    if candidate == "":
        return None, None
    match = _TIME_RE.match(candidate)
    if not match:
        return None, "invalid_time_format"
    return time(int(match.group(1)), int(match.group(2))), None


def parse_football_json(raw_text: str, *, source_url: str | None = None) -> ParsedFile:
    try:
        data = json.loads(raw_text)
    except json.JSONDecodeError as error:
        raise ParseError(f"JSON inválido: {error.msg} (línea {error.lineno}).") from error

    if not isinstance(data, dict):
        raise ParseError("La raíz del archivo debe ser un objeto JSON.")
    name = data.get("name")
    if not isinstance(name, str) or not name.strip():
        raise ParseError("El archivo no contiene el campo 'name'.")
    raw_matches = data.get("matches")
    if not isinstance(raw_matches, list):
        raise ParseError("El archivo no contiene la lista 'matches'.")

    parsed = ParsedFile(name=name.strip())
    for index, item in enumerate(raw_matches):
        if not isinstance(item, dict):
            parsed.issues.append(
                IngestIssue(
                    stage="parse",
                    code="INVALID_MATCH_ENTRY",
                    message=f"El elemento {index} de matches no es un objeto.",
                    details={"index": index},
                    source_ref=source_url,
                )
            )
            continue

        date_value = item.get("date")
        raw_date: date | None = None
        if isinstance(date_value, str):
            try:
                raw_date = date.fromisoformat(date_value.strip())
            except ValueError:
                raw_date = None
        if raw_date is None:
            parsed.issues.append(
                IngestIssue(
                    stage="parse",
                    code="INVALID_MATCH_DATE",
                    message=f"El partido {index} tiene una fecha inválida o ausente.",
                    details={"index": index, "date": str(date_value)},
                    source_ref=source_url,
                )
            )
            continue

        team1 = item.get("team1")
        team2 = item.get("team2")
        if (
            not isinstance(team1, str)
            or not isinstance(team2, str)
            or not team1.strip()
            or not team2.strip()
        ):
            parsed.issues.append(
                IngestIssue(
                    stage="parse",
                    code="INVALID_TEAM_NAMES",
                    message=f"El partido {index} no tiene ambos nombres de equipo.",
                    details={"index": index},
                    source_ref=source_url,
                )
            )
            continue

        match_time, time_issue = _parse_time(item.get("time"))
        if time_issue is not None:
            parsed.issues.append(
                IngestIssue(
                    stage="parse",
                    code="INVALID_MATCH_TIME",
                    message=(
                        f"El partido {index} tiene una hora inválida; "
                        "se usa 00:00 UTC como fecha del calendario."
                    ),
                    details={"index": index, "time": str(item.get("time"))},
                    source_ref=source_url,
                )
            )

        full_time, half_time = _parse_score(item.get("score"))
        round_value = item.get("round")
        parsed.matches.append(
            ParsedMatch(
                round=round_value.strip()
                if isinstance(round_value, str) and round_value.strip()
                else None,
                match_date=raw_date,
                match_time=match_time,
                team1=" ".join(team1.split()),
                team2=" ".join(team2.split()),
                home_score=full_time[0] if full_time else None,
                away_score=full_time[1] if full_time else None,
                home_half_score=half_time[0] if half_time else None,
                away_half_score=half_time[1] if half_time else None,
                raw_index=index,
            )
        )
    return parsed
