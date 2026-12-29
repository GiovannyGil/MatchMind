"""Catálogo explícito de competiciones y recursos públicos de OpenFootball.

Cada competición declara sus temporadas disponibles y el archivo exacto que las
contiene (repositorio, ruta y formato). El catálogo es estático para que una
importación sea reproducible y para no ocultar qué competiciones o temporadas
no existen en la fuente.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

CompetitionType = Literal["LEAGUE", "CUP", "INTERNATIONAL"]
SourceFormat = Literal["json", "txt"]

REPO_BASE_URLS: dict[str, str] = {
    "football_json": "https://raw.githubusercontent.com/openfootball/football.json/master",
    "south_america": "https://raw.githubusercontent.com/openfootball/south-america/master",
    "champions_league": "https://raw.githubusercontent.com/openfootball/champions-league/master",
    "england": "https://raw.githubusercontent.com/openfootball/england/master",
    "espana": "https://raw.githubusercontent.com/openfootball/espana/master",
    "italy": "https://raw.githubusercontent.com/openfootball/italy/master",
    "world_more": "https://raw.githubusercontent.com/openfootball/world.more/master",
    "world": "https://raw.githubusercontent.com/openfootball/world/master",
}


@dataclass(frozen=True)
class SourceFile:
    repo: str
    path: str
    format: SourceFormat


@dataclass(frozen=True)
class CompetitionSpec:
    key: str
    name: str
    country: str
    country_code: str
    type: CompetitionType
    sources: dict[str, SourceFile]


def _football_json(key: str, seasons: list[str]) -> dict[str, SourceFile]:
    return {
        season: SourceFile("football_json", f"{season}/{key}.json", "json") for season in seasons
    }


def _seasons(*items: str) -> list[str]:
    return list(items)


CATALOG: dict[str, CompetitionSpec] = {
    # Inglaterra
    "en.1": CompetitionSpec(
        "en.1",
        "English Premier League",
        "Inglaterra",
        "eng",
        "LEAGUE",
        _football_json(
            "en.1",
            _seasons(
                "2015-16",
                "2016-17",
                "2017-18",
                "2018-19",
                "2019-20",
                "2020-21",
                "2021-22",
                "2022-23",
                "2023-24",
                "2024-25",
                "2025-26",
                "2026-27",
            ),
        ),
    ),
    "en.2": CompetitionSpec(
        "en.2",
        "EFL Championship",
        "Inglaterra",
        "eng",
        "LEAGUE",
        _football_json(
            "en.2",
            _seasons(
                "2015-16",
                "2018-19",
                "2019-20",
                "2020-21",
                "2021-22",
                "2022-23",
                "2023-24",
                "2024-25",
                "2025-26",
                "2026-27",
            ),
        ),
    ),
    "en.3": CompetitionSpec(
        "en.3",
        "EFL League One",
        "Inglaterra",
        "eng",
        "LEAGUE",
        _football_json(
            "en.3",
            _seasons("2015-16", "2018-19", "2019-20", "2020-21", "2024-25", "2025-26"),
        ),
    ),
    "en.4": CompetitionSpec(
        "en.4",
        "EFL League Two",
        "Inglaterra",
        "eng",
        "LEAGUE",
        _football_json(
            "en.4",
            _seasons("2015-16", "2018-19", "2019-20", "2020-21", "2024-25", "2025-26"),
        ),
    ),
    "en.5": CompetitionSpec(
        "en.5",
        "National League (quinta división)",
        "Inglaterra",
        "eng",
        "LEAGUE",
        {
            season: SourceFile("england", f"{season}/5-nationalleague.txt", "txt")
            for season in ("2024-25", "2025-26")
        },
    ),
    "en.fa.cup": CompetitionSpec(
        "en.fa.cup",
        "FA Cup",
        "Inglaterra",
        "eng",
        "CUP",
        {
            season: SourceFile("england", f"{season}/facup.txt", "txt")
            for season in ("2021-22", "2022-23", "2023-24", "2024-25")
        },
    ),
    "en.efl.cup": CompetitionSpec(
        "en.efl.cup",
        "EFL Cup (Carabao Cup)",
        "Inglaterra",
        "eng",
        "CUP",
        {
            season: SourceFile("england", f"{season}/eflcup.txt", "txt")
            for season in ("2021-22", "2022-23", "2023-24", "2024-25")
        },
    ),
    # España
    "es.1": CompetitionSpec(
        "es.1",
        "LaLiga (Primera División)",
        "España",
        "esp",
        "LEAGUE",
        _football_json(
            "es.1",
            _seasons(
                "2015-16",
                "2016-17",
                "2017-18",
                "2018-19",
                "2019-20",
                "2020-21",
                "2021-22",
                "2022-23",
                "2023-24",
                "2024-25",
                "2025-26",
                "2026-27",
            ),
        ),
    ),
    "es.2": CompetitionSpec(
        "es.2",
        "LaLiga Hypermotion (Segunda División)",
        "España",
        "esp",
        "LEAGUE",
        _football_json(
            "es.2",
            _seasons(
                "2015-16",
                "2016-17",
                "2017-18",
                "2018-19",
                "2019-20",
                "2020-21",
                "2024-25",
                "2025-26",
            ),
        ),
    ),
    "es.cup": CompetitionSpec(
        "es.cup",
        "Copa del Rey",
        "España",
        "esp",
        "CUP",
        {
            season: SourceFile("espana", f"{season}/cup.txt", "txt")
            for season in ("2020-21", "2021-22", "2022-23", "2023-24", "2024-25")
        },
    ),
    # Italia
    "it.1": CompetitionSpec(
        "it.1",
        "Serie A",
        "Italia",
        "ita",
        "LEAGUE",
        _football_json(
            "it.1",
            _seasons(
                "2015-16",
                "2016-17",
                "2017-18",
                "2018-19",
                "2019-20",
                "2020-21",
                "2021-22",
                "2022-23",
                "2023-24",
                "2024-25",
                "2025-26",
                "2026-27",
            ),
        ),
    ),
    "it.2": CompetitionSpec(
        "it.2",
        "Serie B",
        "Italia",
        "ita",
        "LEAGUE",
        _football_json(
            "it.2",
            _seasons(
                "2015-16",
                "2016-17",
                "2017-18",
                "2018-19",
                "2019-20",
                "2020-21",
                "2024-25",
                "2025-26",
            ),
        ),
    ),
    "it.3a": CompetitionSpec(
        "it.3a",
        "Serie C (North & Central West)",
        "Italia",
        "ita",
        "LEAGUE",
        {"2024-25": SourceFile("italy", "2024-25/3-seriec_a.txt", "txt")},
    ),
    "it.3b": CompetitionSpec(
        "it.3b",
        "Serie C (North & Central East)",
        "Italia",
        "ita",
        "LEAGUE",
        {"2024-25": SourceFile("italy", "2024-25/3-seriec_b.txt", "txt")},
    ),
    "it.3c": CompetitionSpec(
        "it.3c",
        "Serie C (South)",
        "Italia",
        "ita",
        "LEAGUE",
        {"2024-25": SourceFile("italy", "2024-25/3-seriec_c.txt", "txt")},
    ),
    "it.cup": CompetitionSpec(
        "it.cup",
        "Coppa Italia",
        "Italia",
        "ita",
        "CUP",
        {
            season: SourceFile("italy", f"{season}/cup.txt", "txt")
            for season in ("2020-21", "2021-22", "2022-23", "2023-24", "2024-25")
        },
    ),
    # México
    "mx.1": CompetitionSpec(
        "mx.1",
        "Liga MX",
        "México",
        "mex",
        "LEAGUE",
        {
            season: SourceFile("world", f"north-america/mexico/{season}_mx1.txt", "txt")
            for season in (
                "2018-19",
                "2019-20",
                "2020-21",
                "2021-22",
                "2022-23",
                "2023-24",
                "2024-25",
            )
        },
    ),
    "mx.2": CompetitionSpec(
        "mx.2",
        "Liga de Expansión MX (Ascenso)",
        "México",
        "mex",
        "LEAGUE",
        {
            "2018-19": SourceFile(
                "world", "north-america/mexico/2018-19_mx2ascenso.txt", "txt"
            ),
            "2019-20": SourceFile(
                "world", "north-america/mexico/2019-20_mx2ascenso.txt", "txt"
            ),
            **{
                season: SourceFile(
                    "world", f"north-america/mexico/{season}_mx2expansion.txt", "txt"
                )
                for season in ("2020-21", "2021-22", "2022-23", "2023-24", "2024-25")
            },
        },
    ),
    # Brasil
    "br.1": CompetitionSpec(
        "br.1",
        "Brasileirão Série A",
        "Brasil",
        "bra",
        "LEAGUE",
        {
            str(year): SourceFile("south_america", f"brazil/{year}_br1.txt", "txt")
            for year in range(2018, 2027)
        },
    ),
    "br.2": CompetitionSpec(
        "br.2",
        "Brasileirão Série B",
        "Brasil",
        "bra",
        "LEAGUE",
        {
            str(year): SourceFile("south_america", f"brazil/{year}_br2.txt", "txt")
            for year in range(2018, 2026)
        },
    ),
    "br.cup": CompetitionSpec(
        "br.cup",
        "Copa do Brasil",
        "Brasil",
        "bra",
        "CUP",
        {
            "2023": SourceFile("world_more", "2023/br.cup.txt", "txt"),
            "2025": SourceFile("south_america", "brazil/2025_brcup.txt", "txt"),
        },
    ),
    # Argentina
    "ar.1": CompetitionSpec(
        "ar.1",
        "Primera División de Argentina",
        "Argentina",
        "arg",
        "LEAGUE",
        {
            season: SourceFile("south_america", f"argentina/{season}_ar1.txt", "txt")
            for season in (
                "2018-19",
                "2019-20",
                "2020",
                "2021",
                "2022",
                "2023",
                "2024",
                "2025",
            )
        },
    ),
    "ar.cup": CompetitionSpec(
        "ar.cup",
        "Copa Argentina",
        "Argentina",
        "arg",
        "CUP",
        {
            "2023": SourceFile("world_more", "2023/ar.cup.txt", "txt"),
        },
    ),
    # Colombia
    "co.1": CompetitionSpec(
        "co.1",
        "Categoría Primera A (Liga BetPlay)",
        "Colombia",
        "col",
        "LEAGUE",
        {
            str(year): SourceFile("south_america", f"colombia/{year}_co1.txt", "txt")
            for year in (2023, 2024, 2025)
        },
    ),
    # UEFA
    "uefa.cl": CompetitionSpec(
        "uefa.cl",
        "UEFA Champions League",
        "UEFA",
        "uefa",
        "INTERNATIONAL",
        {
            **{
                season: SourceFile("football_json", f"{season}/uefa.cl.json", "json")
                for season in (
                    "2015-16",
                    "2016-17",
                    "2017-18",
                    "2018-19",
                    "2019-20",
                    "2024-25",
                )
            },
            **{
                season: SourceFile("champions_league", f"{season}/cl.txt", "txt")
                for season in ("2020-21", "2021-22", "2022-23", "2023-24", "2025-26")
            },
        },
    ),
    "uefa.el": CompetitionSpec(
        "uefa.el",
        "UEFA Europa League",
        "UEFA",
        "uefa",
        "INTERNATIONAL",
        {
            season: SourceFile("champions_league", f"{season}/el.txt", "txt")
            for season in ("2020-21", "2021-22", "2022-23", "2023-24", "2024-25")
        },
    ),
    "uefa.conf": CompetitionSpec(
        "uefa.conf",
        "UEFA Conference League",
        "UEFA",
        "uefa",
        "INTERNATIONAL",
        {
            season: SourceFile("champions_league", f"{season}/conf.txt", "txt")
            for season in ("2021-22", "2022-23", "2023-24", "2024-25")
        },
    ),
    # CONMEBOL
    "copa.l": CompetitionSpec(
        "copa.l",
        "CONMEBOL Libertadores",
        "CONMEBOL",
        "conmebol",
        "INTERNATIONAL",
        {
            str(year): SourceFile(
                "south_america", f"copa-libertadores/{year}_copal.txt", "txt"
            )
            for year in range(2018, 2027)
        },
    ),
    "copa.s": CompetitionSpec(
        "copa.s",
        "CONMEBOL Sudamericana",
        "CONMEBOL",
        "conmebol",
        "INTERNATIONAL",
        {
            str(year): SourceFile(
                "south_america", f"copa-libertadores/{year}_copas.txt", "txt"
            )
            for year in range(2018, 2026)
        },
    ),
}

COMPETITIONS = CATALOG


def catalog_seasons() -> list[str]:
    """Unión ordenada de temporadas disponibles en el catálogo."""
    seasons = {season for spec in CATALOG.values() for season in spec.sources}
    return sorted(seasons, key=_season_sort_key)


def _season_sort_key(season: str) -> tuple[int, int, str]:
    head = season.split("-", 1)[0]
    try:
        start = int(head)
    except ValueError:
        start = 0
    cross_year = 1 if "-" in season else 0
    return (start, cross_year, season)


def available_competitions_by_country() -> dict[str, list[str]]:
    grouped: dict[str, list[str]] = {}
    for spec in CATALOG.values():
        grouped.setdefault(spec.country, []).append(spec.key)
    return grouped
