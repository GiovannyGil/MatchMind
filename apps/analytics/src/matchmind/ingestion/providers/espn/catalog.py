"""Catálogo de temporadas recientes ausentes en OpenFootball servidas por ESPN.

Solo se declaran temporadas que OpenFootball no publica para cada competición,
de modo que la importación complementaria no duplique partidos del mismo año.
Las claves de competición, nombres, países y tipos se reutilizan del catálogo
OpenFootball para enlazar las entidades con las ya importadas.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

SeasonMode = Literal["cross", "calendar"]


@dataclass(frozen=True)
class EspnCompetitionSpec:
    key: str
    slug: str
    mode: SeasonMode
    seasons: tuple[str, ...]


ESPN_CATALOG: dict[str, EspnCompetitionSpec] = {
    # Inglaterra
    "en.3": EspnCompetitionSpec("en.3", "eng.3", "cross", ("2026-27",)),
    "en.4": EspnCompetitionSpec("en.4", "eng.4", "cross", ("2026-27",)),
    "en.5": EspnCompetitionSpec("en.5", "eng.5", "cross", ("2026-27",)),
    "en.fa.cup": EspnCompetitionSpec(
        "en.fa.cup", "eng.fa", "cross", ("2025-26", "2026-27")
    ),
    "en.efl.cup": EspnCompetitionSpec(
        "en.efl.cup", "eng.league_cup", "cross", ("2025-26", "2026-27")
    ),
    # España
    "es.2": EspnCompetitionSpec("es.2", "esp.2", "cross", ("2026-27",)),
    "es.cup": EspnCompetitionSpec(
        "es.cup", "esp.copa_del_rey", "cross", ("2025-26", "2026-27")
    ),
    # Italia
    "it.2": EspnCompetitionSpec("it.2", "ita.2", "cross", ("2026-27",)),
    "it.cup": EspnCompetitionSpec(
        "it.cup", "ita.coppa_italia", "cross", ("2025-26", "2026-27")
    ),
    # México
    "mx.1": EspnCompetitionSpec("mx.1", "mex.1", "cross", ("2025-26", "2026-27")),
    "mx.2": EspnCompetitionSpec("mx.2", "mex.2", "cross", ("2025-26", "2026-27")),
    # Brasil
    "br.2": EspnCompetitionSpec("br.2", "bra.2", "calendar", ("2026",)),
    # Argentina
    "ar.1": EspnCompetitionSpec("ar.1", "arg.1", "calendar", ("2026",)),
    "ar.cup": EspnCompetitionSpec(
        "ar.cup", "arg.copa", "calendar", ("2024", "2025", "2026")
    ),
    # Colombia
    "co.1": EspnCompetitionSpec("co.1", "col.1", "calendar", ("2026",)),
    # UEFA
    "uefa.cl": EspnCompetitionSpec("uefa.cl", "uefa.champions", "cross", ("2026-27",)),
    "uefa.el": EspnCompetitionSpec(
        "uefa.el", "uefa.europa", "cross", ("2025-26", "2026-27")
    ),
    "uefa.conf": EspnCompetitionSpec(
        "uefa.conf", "uefa.europa.conf", "cross", ("2025-26", "2026-27")
    ),
    # CONMEBOL
    "copa.s": EspnCompetitionSpec(
        "copa.s", "conmebol.sudamericana", "calendar", ("2026",)
    ),
}

SEASONS: list[str] = sorted(
    {season for spec in ESPN_CATALOG.values() for season in spec.seasons},
    key=lambda season: (int(season.split("-", 1)[0]), "-" in season, season),
)


def season_for_date(mode: SeasonMode, year: int, month: int) -> str:
    if mode == "calendar":
        return str(year)
    if month >= 7:
        return f"{year}-{str(year + 1)[-2:]}"
    return f"{year - 1}-{str(year)[-2:]}"


def season_years(season: str, mode: SeasonMode) -> tuple[int, ...]:
    if mode == "calendar":
        return (int(season),)
    start = int(season.split("-", 1)[0])
    return (start, start + 1)


def season_label(season: str) -> str:
    return season.replace("-", "/")
