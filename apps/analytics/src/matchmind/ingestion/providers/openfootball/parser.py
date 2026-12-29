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


_MONTHS = {
    "Jan": 1,
    "Feb": 2,
    "Mar": 3,
    "Apr": 4,
    "May": 5,
    "Jun": 6,
    "Jul": 7,
    "Aug": 8,
    "Sep": 9,
    "Oct": 10,
    "Nov": 11,
    "Dec": 12,
}
_WEEKDAY = r"(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Mo|Tu|We|Th|Fr|Sa|Su)"
_MONTH = r"(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)"
_DATE_MONTH_FIRST_RE = re.compile(rf"^(?:{_WEEKDAY},?\s+)?{_MONTH}\s+(\d{{1,2}})(?:\s+(\d{{4}}))?$")
_DATE_DAY_FIRST_RE = re.compile(rf"^(?:{_WEEKDAY},?\s+)?(\d{{1,2}})\s+{_MONTH}(?:\s+(\d{{4}}))?$")
_DATE_ISO_RE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")
_SECTION_RE = re.compile(r"^\s*[▪•»]\s*(.+?)\s*$")
_TIME_PREFIX_RE = re.compile(r"^(\d{1,2}):(\d{2})(?:\s+|$)")
_SCORE_FIND_RE = re.compile(r"(?<!\S)(\d{1,2})\s*-\s*(\d{1,2})(?=\s|$|\(|,|\.|\[)")
_SCORE_TOKEN_RE = re.compile(
    r"(\d{1,2})\s*-\s*(\d{1,2})\s*(pen\.?|pens\b|a\.e\.t\.?|aet\b)?",
    re.IGNORECASE,
)
_BRACKET_TAG_RE = re.compile(r"\[([^\]]+)\]")
_NOT_PLAYED_TAGS = {"cancelled", "canceled", "postponed", "abandoned", "suspended", "w/o"}


def _season_years(season: str | None) -> tuple[int, int, bool]:
    if season and re.fullmatch(r"\d{4}-\d{2}", season):
        start = int(season[:4])
        return start, start + 1, True
    if season and re.fullmatch(r"\d{4}", season):
        year = int(season)
        return year, year, False
    year = date.today().year
    return year, year, False


def _infer_year(month: int, season: str | None) -> int:
    start_year, end_year, cross_year = _season_years(season)
    if not cross_year:
        return start_year
    return end_year if month <= 6 else start_year


def _parse_txt_date(
    value: str, *, season: str | None
) -> tuple[date | None, str | None]:
    candidate = " ".join(value.split())
    iso = _DATE_ISO_RE.match(candidate)
    if iso:
        try:
            return date(int(iso.group(1)), int(iso.group(2)), int(iso.group(3))), None
        except ValueError:
            return None, "INVALID_MATCH_DATE"
    match = _DATE_MONTH_FIRST_RE.match(candidate)
    if match:
        month_name, day_raw, year_raw = match.groups()
        month = _MONTHS[month_name]
        day = int(day_raw)
        year = int(year_raw) if year_raw else _infer_year(month, season)
        try:
            return date(year, month, day), None
        except ValueError:
            return None, "INVALID_MATCH_DATE"
    day_first = _DATE_DAY_FIRST_RE.match(candidate)
    if day_first:
        day_raw, month_name, year_raw = day_first.groups()
        month = _MONTHS[month_name]
        day = int(day_raw)
        year = int(year_raw) if year_raw else _infer_year(month, season)
        try:
            return date(year, month, day), None
        except ValueError:
            return None, "INVALID_MATCH_DATE"
    return None, None


def _parse_txt_score(
    score_text: str,
) -> tuple[tuple[int, int] | None, tuple[int, int] | None, bool]:
    """Devuelve (marcador_90, descanso, solo_penales).

    En Football.TXT los penales no son goles. Cuando el archivo trae el marcador
    de 90/120 minutos entre paréntesis se prefiere ese resultado; los penales
    quedan fuera del marcador de goles.
    """
    paren_pairs: list[tuple[int, int]] = []
    for group in re.findall(r"\(([^)]*)\)", score_text):
        for pair in re.findall(r"(\d{1,2})\s*-\s*(\d{1,2})", group):
            paren_pairs.append((int(pair[0]), int(pair[1])))

    core = re.sub(r"\([^)]*\)", " ", score_text)
    tokens: list[tuple[tuple[int, int], str | None]] = []
    for match in _SCORE_TOKEN_RE.finditer(core):
        qualifier = match.group(3)
        normalized = qualifier.lower().rstrip(".") if qualifier else None
        if normalized in {"pen", "pens", "p"}:
            normalized = "pen"
        elif normalized in {"aet", "a", "a.e.t"}:
            normalized = "aet"
        else:
            normalized = None
        tokens.append(((int(match.group(1)), int(match.group(2))), normalized))

    unqualified = [pair for pair, qualifier in tokens if qualifier is None]
    extra_time = [pair for pair, qualifier in tokens if qualifier == "aet"]
    penalties = [pair for pair, qualifier in tokens if qualifier == "pen"]

    full_time: tuple[int, int] | None = None
    half_time: tuple[int, int] | None = None

    if unqualified:
        full_time = unqualified[0]
        if paren_pairs:
            half_time = paren_pairs[-1]
    elif paren_pairs:
        full_time = paren_pairs[0]
        if len(paren_pairs) >= 2:
            half_time = paren_pairs[1]
    elif extra_time:
        full_time = extra_time[0]
    elif penalties:
        return None, None, True

    return full_time, half_time, False


def parse_football_txt(
    raw_text: str,
    *,
    season: str | None = None,
    source_url: str | None = None,
) -> ParsedFile:
    lines = raw_text.splitlines()
    title: str | None = None
    for line in lines:
        stripped = line.strip()
        if stripped.startswith("="):
            candidate = stripped.lstrip("=").strip()
            if candidate:
                title = candidate
                break
    if title is None:
        raise ParseError("El archivo Football.TXT no contiene un título '= ...'.")

    parsed = ParsedFile(name=title)
    current_date: date | None = None
    current_round: str | None = None

    for index, raw_line in enumerate(lines):
        if not raw_line.strip():
            continue
        stripped = raw_line.strip()
        if stripped.startswith("#"):
            continue
        section = _SECTION_RE.match(raw_line)
        if section:
            current_round = section.group(1).strip()
            continue
        if stripped.startswith("="):
            continue

        # Las líneas de fecha no contienen un partido (" v ") y comienzan con día/mes.
        if " v " not in stripped:
            parsed_date, date_issue = _parse_txt_date(stripped, season=season)
            if parsed_date is not None:
                current_date = parsed_date
                continue
            if date_issue is not None:
                parsed.issues.append(
                    IngestIssue(
                        stage="parse",
                        code=date_issue,
                        message=f"La línea {index + 1} tiene una fecha inválida: {stripped}",
                        details={"index": index, "date": stripped},
                        source_ref=source_url,
                    )
                )
            continue

        line = stripped
        match_time: time | None = None
        time_match = _TIME_PREFIX_RE.match(line)
        if time_match:
            hour = int(time_match.group(1))
            minute = int(time_match.group(2))
            if hour <= 23 and minute <= 59:
                match_time = time(hour, minute)
                line = line[time_match.end() :]
            else:
                parsed.issues.append(
                    IngestIssue(
                        stage="parse",
                        code="INVALID_MATCH_TIME",
                        message=(
                            f"El partido en la línea {index + 1} tiene una hora inválida; "
                            "se usa 00:00 UTC."
                        ),
                        details={"index": index, "line": index + 1},
                        source_ref=source_url,
                    )
                )
                line = line[time_match.end() :]

        teams = re.match(r"^(?P<home>.+?)\s+v\s+(?P<rest>.+)$", line)
        if not teams:
            continue
        home = " ".join(teams.group("home").split())
        rest = teams.group("rest").strip()

        # Quita estadio y anotaciones entre corchetes.
        rest = re.split(r"\s+@\s+", rest, maxsplit=1)[0].strip()
        tags = {tag.strip().lower() for tag in _BRACKET_TAG_RE.findall(rest)}
        rest = " ".join(_BRACKET_TAG_RE.sub(" ", rest).split())

        if tags & _NOT_PLAYED_TAGS:
            parsed.issues.append(
                IngestIssue(
                    stage="parse",
                    code="MATCH_NOT_PLAYED",
                    message=(
                        f"Partido no disputado en la línea {index + 1} "
                        f"({', '.join(sorted(tags & _NOT_PLAYED_TAGS))}); se omite."
                    ),
                    details={"index": index, "line": index + 1, "tags": sorted(tags)},
                    source_ref=source_url,
                )
            )
            continue

        score_match = _SCORE_FIND_RE.search(rest)
        score_text: str | None = None
        if score_match:
            away = rest[: score_match.start()].strip()
            score_text = rest[score_match.start() :].strip()
        else:
            away = rest.strip()
        away = " ".join(away.split())

        if not home or not away:
            parsed.issues.append(
                IngestIssue(
                    stage="parse",
                    code="INVALID_TEAM_NAMES",
                    message=f"El partido en la línea {index + 1} no tiene ambos equipos.",
                    details={"index": index, "line": index + 1},
                    source_ref=source_url,
                )
            )
            continue
        if current_date is None:
            parsed.issues.append(
                IngestIssue(
                    stage="parse",
                    code="MISSING_MATCH_DATE",
                    message=f"El partido en la línea {index + 1} no tiene una fecha asociada.",
                    details={"index": index, "line": index + 1},
                    source_ref=source_url,
                )
            )
            continue

        full_time: tuple[int, int] | None = None
        half_time: tuple[int, int] | None = None
        if score_text is not None:
            full_time, half_time, penalty_only = _parse_txt_score(score_text)
            if penalty_only:
                parsed.issues.append(
                    IngestIssue(
                        stage="parse",
                        code="PENALTY_ONLY_SCORE",
                        message=(
                            f"El partido en la línea {index + 1} solo informa penales sin "
                            "marcador de goles; se omite para no inventar el resultado."
                        ),
                        details={"index": index, "line": index + 1, "score": score_text},
                        source_ref=source_url,
                    )
                )
                continue

        parsed.matches.append(
            ParsedMatch(
                round=current_round,
                match_date=current_date,
                match_time=match_time,
                team1=home,
                team2=away,
                home_score=full_time[0] if full_time else None,
                away_score=full_time[1] if full_time else None,
                home_half_score=half_time[0] if half_time else None,
                away_half_score=half_time[1] if half_time else None,
                raw_index=index,
            )
        )

    return parsed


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
