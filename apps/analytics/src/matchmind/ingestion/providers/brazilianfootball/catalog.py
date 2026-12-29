"""Catálogo reducido de Copa do Brasil reciente en BrazilianFootball/Data.

Solo declara temporadas ausentes en OpenFootball (2024 y 2026) para evitar
duplicar partidos ya importados del mismo año.
"""

from __future__ import annotations

from dataclasses import dataclass

from matchmind.ingestion.providers.openfootball.catalog import SourceFile

BASE_URLS: dict[str, str] = {
    "brazilianfootball": "https://raw.githubusercontent.com/BrazilianFootball/Data/master",
}


@dataclass(frozen=True)
class BrazilianCompetitionSpec:
    key: str
    sources: dict[str, SourceFile]


CATALOG: dict[str, BrazilianCompetitionSpec] = {
    "br.cup": BrazilianCompetitionSpec(
        key="br.cup",
        sources={
            season: SourceFile(
                "brazilianfootball",
                f"results/processed/CdB_{season}_games.json",
                "json",
            )
            for season in ("2024", "2026")
        },
    ),
}

SEASONS: list[str] = sorted({season for spec in CATALOG.values() for season in spec.sources})
