from __future__ import annotations

import json
import re
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta, timezone
from typing import Any

from matchmind.ingestion.contracts import IngestIssue
from matchmind.normalization.text import clean_display_name

BRT = timezone(timedelta(hours=-3))
_DATE_RE = re.compile(r"^\s*(\d{1,2})/(\d{1,2})/(\d{4})\s*$")
_TIME_RE = re.compile(r"^\s*(\d{1,2}):(\d{2})\s*$")
_RESULT_RE = re.compile(r"^\s*(\d+)\s*[xX×]\s*(\d+)\s*$")


class BrazilianFootballParseError(ValueError):
    """Respuesta JSON de BrazilianFootball/Data con estructura inesperada."""


@dataclass(frozen=True)
class ParsedBrazilianMatch:
    game_code: str
    scheduled_at: datetime
    match_date: date
    home_name: str
    away_name: str
    home_score: int
    away_score: int


def normalize_team_name(raw: str) -> str:
    cleaned = raw.replace(" / ", " ").replace("/", " ")
    return clean_display_name(cleaned)


def _parse_date(raw: Any) -> date | None:
    if not isinstance(raw, str):
        return None
    match = _DATE_RE.match(raw)
    if not match:
        return None
    day, month, year = (int(part) for part in match.groups())
    try:
        return date(year, month, day)
    except ValueError:
        return None


def _parse_time(raw: Any) -> time | None:
    if not isinstance(raw, str) or not raw.strip():
        return None
    match = _TIME_RE.match(raw)
    if not match:
        return None
    hour, minute = (int(part) for part in match.groups())
    try:
        return time(hour, minute)
    except ValueError:
        return None


def _parse_result(raw: Any) -> tuple[int, int] | None:
    if not isinstance(raw, str):
        return None
    match = _RESULT_RE.match(raw)
    if not match:
        return None
    return int(match.group(1)), int(match.group(2))


def parse_cdb_json(
    text: str, *, source_url: str
) -> tuple[list[ParsedBrazilianMatch], list[IngestIssue]]:
    try:
        payload = json.loads(text)
    except json.JSONDecodeError as error:
        raise BrazilianFootballParseError(
            f"Respuesta JSON inválida de BrazilianFootball/Data: {error}"
        ) from error
    if not isinstance(payload, dict):
        raise BrazilianFootballParseError("El JSON de Copa do Brasil no es un objeto.")

    matches: list[ParsedBrazilianMatch] = []
    issues: list[IngestIssue] = []
    for game_code, raw in payload.items():
        if not isinstance(raw, dict):
            issues.append(
                IngestIssue(
                    stage="parse",
                    code="INVALID_RECORD",
                    message="Registro de partido inválido; se omite.",
                    details={"gameCode": str(game_code)},
                    source_ref=source_url,
                )
            )
            continue
        match_date = _parse_date(raw.get("Date"))
        kickoff = _parse_time(raw.get("Time"))
        if match_date is None or kickoff is None:
            issues.append(
                IngestIssue(
                    stage="parse",
                    code="INVALID_DATE",
                    message="Partido con fecha u hora inválida; se omite.",
                    details={"gameCode": str(game_code)},
                    source_ref=source_url,
                )
            )
            continue
        home_name = normalize_team_name(str(raw.get("Home") or ""))
        away_name = normalize_team_name(str(raw.get("Away") or ""))
        if not home_name or not away_name:
            issues.append(
                IngestIssue(
                    stage="parse",
                    code="MISSING_TEAM",
                    message="Partido sin equipo local o visitante; se omite.",
                    details={"gameCode": str(game_code)},
                    source_ref=source_url,
                )
            )
            continue
        result = _parse_result(raw.get("Result"))
        if result is None:
            issues.append(
                IngestIssue(
                    stage="parse",
                    code="INVALID_SCORE",
                    message="Partido sin marcador reconocible (formato 'N X M'); se omite.",
                    details={"gameCode": str(game_code), "result": str(raw.get("Result"))},
                    source_ref=source_url,
                )
            )
            continue
        home_score, away_score = result
        local_kickoff = datetime.combine(match_date, kickoff, tzinfo=BRT)
        matches.append(
            ParsedBrazilianMatch(
                game_code=str(game_code),
                scheduled_at=local_kickoff.astimezone(UTC),
                match_date=match_date,
                home_name=home_name,
                away_name=away_name,
                home_score=home_score,
                away_score=away_score,
            )
        )
    return matches, issues
