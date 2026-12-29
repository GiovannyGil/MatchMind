from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any, Literal

EventStatus = Literal["FINISHED", "SCHEDULED", "SKIPPED"]

_SKIPPED_STATUS_CODES: dict[str, tuple[str, str]] = {
    "STATUS_POSTPONED": ("MATCH_POSTPONED", "Partido aplazado en la fuente; se omite."),
    "STATUS_CANCELED": ("MATCH_CANCELED", "Partido cancelado en la fuente; se omite."),
    "STATUS_CANCELLED": ("MATCH_CANCELED", "Partido cancelado en la fuente; se omite."),
    "STATUS_ABANDONED": ("MATCH_ABANDONED", "Partido abandonado en la fuente; se omite."),
    "STATUS_SUSPENDED": ("MATCH_SUSPENDED", "Partido suspendido en la fuente; se omite."),
    "STATUS_FORFEIT": ("MATCH_NOT_PLAYED", "Partido no disputado en la fuente; se omite."),
}


class EspnParseError(ValueError):
    """Respuesta de ESPN que no tiene la estructura esperada."""


@dataclass(frozen=True)
class ParsedEspnEvent:
    event_id: str
    scheduled_at: datetime
    home_name: str
    away_name: str
    home_team_id: str | None
    away_team_id: str | None
    home_score: int | None
    away_score: int | None
    status: EventStatus
    skip_code: str | None = None
    skip_message: str | None = None
    round: str | None = None


def _parse_datetime(value: Any) -> datetime | None:
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=UTC)
    return parsed.astimezone(UTC)


def _parse_score(value: Any) -> int | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, dict):
        value = value.get("displayValue", value.get("value"))
    if value is None:
        return None
    try:
        number = float(str(value).strip())
    except ValueError:
        return None
    if not number.is_integer():
        return None
    return int(number)


def _status_name(status: dict[str, Any]) -> tuple[str, bool, str]:
    status_type = status.get("type")
    if not isinstance(status_type, dict):
        return "", False, ""
    name = str(status_type.get("name") or "").upper()
    completed = status_type.get("completed") is True
    state = str(status_type.get("state") or "").lower()
    return name, completed, state


def _round_from_competition(competition: dict[str, Any]) -> str | None:
    alt_note = competition.get("altGameNote")
    if isinstance(alt_note, str) and alt_note.strip():
        _, separator, tail = alt_note.strip().partition(",")
        return tail.strip() if separator and tail.strip() else alt_note.strip()
    return None


def _parse_event(raw: Any) -> ParsedEspnEvent | None:
    if not isinstance(raw, dict):
        return None
    event_id = str(raw.get("id") or "").strip()
    scheduled_at = _parse_datetime(raw.get("date"))
    if not event_id or scheduled_at is None:
        return None
    competitions = raw.get("competitions")
    if not isinstance(competitions, list) or not competitions:
        return None
    competition = competitions[0]
    if not isinstance(competition, dict):
        return None
    competitors = competition.get("competitors")
    if not isinstance(competitors, list):
        return None
    home: dict[str, Any] | None = None
    away: dict[str, Any] | None = None
    for competitor in competitors:
        if not isinstance(competitor, dict):
            continue
        side = str(competitor.get("homeAway") or "").lower()
        if side == "home":
            home = competitor
        elif side == "away":
            away = competitor
    if home is None or away is None:
        return None

    def _team(competitor: dict[str, Any]) -> tuple[str, str | None]:
        team = competitor.get("team")
        if not isinstance(team, dict):
            return "", None
        name = str(team.get("displayName") or team.get("name") or "").strip()
        team_id = str(team.get("id") or "").strip() or None
        return name, team_id

    home_name, home_team_id = _team(home)
    away_name, away_team_id = _team(away)
    if not home_name or not away_name:
        return None

    status = raw.get("status")
    name, completed, state = _status_name(status if isinstance(status, dict) else {})
    round_label = _round_from_competition(competition)

    if completed or name.startswith("STATUS_FINAL") or name == "STATUS_FULL_TIME":
        return ParsedEspnEvent(
            event_id=event_id,
            scheduled_at=scheduled_at,
            home_name=home_name,
            away_name=away_name,
            home_team_id=home_team_id,
            away_team_id=away_team_id,
            home_score=_parse_score(home.get("score")),
            away_score=_parse_score(away.get("score")),
            status="FINISHED",
            round=round_label,
        )
    if name in _SKIPPED_STATUS_CODES:
        code, message = _SKIPPED_STATUS_CODES[name]
        return ParsedEspnEvent(
            event_id=event_id,
            scheduled_at=scheduled_at,
            home_name=home_name,
            away_name=away_name,
            home_team_id=home_team_id,
            away_team_id=away_team_id,
            home_score=None,
            away_score=None,
            status="SKIPPED",
            skip_code=code,
            skip_message=message,
            round=round_label,
        )
    if name == "STATUS_SCHEDULED" or state == "pre":
        return ParsedEspnEvent(
            event_id=event_id,
            scheduled_at=scheduled_at,
            home_name=home_name,
            away_name=away_name,
            home_team_id=home_team_id,
            away_team_id=away_team_id,
            home_score=None,
            away_score=None,
            status="SCHEDULED",
            round=round_label,
        )
    return ParsedEspnEvent(
        event_id=event_id,
        scheduled_at=scheduled_at,
        home_name=home_name,
        away_name=away_name,
        home_team_id=home_team_id,
        away_team_id=away_team_id,
        home_score=None,
        away_score=None,
        status="SKIPPED",
        skip_code="MATCH_STATUS_UNSUPPORTED",
        skip_message=f"Estado de partido no soportado ({name or 'desconocido'}); se omite.",
        round=round_label,
    )


def parse_espn_scoreboard(text: str) -> list[ParsedEspnEvent]:
    try:
        payload = json.loads(text)
    except json.JSONDecodeError as error:
        raise EspnParseError(f"Respuesta JSON inválida de ESPN: {error}") from error
    if not isinstance(payload, dict):
        raise EspnParseError("La respuesta de ESPN no es un objeto JSON.")
    events = payload.get("events")
    if not isinstance(events, list):
        raise EspnParseError("La respuesta de ESPN no incluye la lista 'events'.")
    parsed: list[ParsedEspnEvent] = []
    for raw in events:
        event = _parse_event(raw)
        if event is not None:
            parsed.append(event)
    return parsed
