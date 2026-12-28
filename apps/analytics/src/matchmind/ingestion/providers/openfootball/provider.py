from __future__ import annotations

import hashlib
from dataclasses import dataclass
from datetime import UTC, date, datetime
from typing import Any

from matchmind.ingestion.contracts import (
    IngestionPayload,
    IngestIssue,
    NormalizedCompetition,
    NormalizedFixture,
    NormalizedSeason,
    NormalizedTeam,
    ProviderDescriptor,
    RawRecordRef,
)
from matchmind.ingestion.providers.base import IngestionProvider, ProviderError
from matchmind.ingestion.providers.openfootball.client import OpenFootballClient
from matchmind.ingestion.providers.openfootball.parser import (
    ParsedMatch,
    ParseError,
    parse_football_json,
)
from matchmind.ingestion.storage.raw import save_raw_snapshot
from matchmind.normalization.text import clean_display_name, slugify_identifier


@dataclass(frozen=True)
class CompetitionSpec:
    key: str
    name: str
    country: str
    country_code: str


COMPETITIONS: dict[str, CompetitionSpec] = {
    "en.1": CompetitionSpec("en.1", "English Premier League", "Inglaterra", "eng"),
    "es.1": CompetitionSpec("es.1", "Spain Primera División", "España", "esp"),
    "de.1": CompetitionSpec("de.1", "Deutsche Bundesliga", "Alemania", "ger"),
    "it.1": CompetitionSpec("it.1", "Italian Serie A", "Italia", "ita"),
    "fr.1": CompetitionSpec("fr.1", "French Ligue 1", "Francia", "fra"),
}

SEASONS: list[str] = [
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
]

MAX_REASONABLE_GOALS = 30


def season_label(season: str) -> str:
    return season.replace("-", "/")


def team_external_id(country_code: str, team_name: str) -> str:
    return f"team:{country_code}:{slugify_identifier(team_name)}"


def fixture_external_id(
    competition_key: str,
    season: str,
    parsed: ParsedMatch,
    home_external_id: str,
    away_external_id: str,
) -> str:
    key_parts = "|".join(
        [
            season,
            parsed.round or "",
            parsed.match_date.isoformat(),
            parsed.match_time.isoformat() if parsed.match_time else "",
            home_external_id,
            away_external_id,
        ]
    )
    digest = hashlib.sha256(key_parts.encode("utf-8")).hexdigest()[:24]
    return f"fixture:{competition_key}:{digest}"


class OpenFootballProvider(IngestionProvider):
    descriptor = ProviderDescriptor(
        key="openfootball",
        name="OpenFootball (football.json)",
        kind="open_dataset",
        description=(
            "Calendarios y resultados históricos de ligas europeas en archivos JSON públicos. "
            "La integración inicial cubre las primeras divisiones de Inglaterra, España, Alemania, "
            "Italia y Francia desde la temporada 2015-16 hasta 2026-27."
        ),
        homepage_url="https://github.com/openfootball/football.json",
        license_name="CC0-1.0 (Creative Commons Zero)",
        license_url="https://creativecommons.org/publicdomain/zero/1.0/",
        terms_url="https://github.com/openfootball/football.json",
        decision="APPROVED",
        commercial_use_allowed=True,
        ml_training_allowed=True,
        redistribution_allowed=True,
        coverage=[f"{spec.name} ({spec.key}) — {spec.country}" for spec in COMPETITIONS.values()],
        available_competitions=list(COMPETITIONS.keys()),
        default_competitions=["en.1"],
        seasons=SEASONS,
        requires_credentials=False,
        configured=True,
        fields_available=[
            "competición",
            "temporada",
            "jornada",
            "fecha",
            "hora (cuando existe)",
            "equipo local",
            "equipo visitante",
            "marcador final",
            "marcador al descanso (cuando existe)",
        ],
        fields_not_available=[
            "lesiones",
            "sanciones",
            "alineaciones",
            "cuotas y mercados",
            "xG",
            "tiros, posesión y eventos",
            "estadísticas individuales de jugadores",
            "fecha de publicación",
        ],
        notes=[
            "Licencia CC0-1.0 verificada en el repositorio openfootball/football.json "
            "(GitHub API).",
            "La fuente no informa zona horaria; la hora del archivo se conserva como UTC "
            "sin conversión (aproximación documentada).",
            "Es un archivo histórico estático sin published_at; "
            "la elegibilidad temporal usa la fecha del partido.",
            "Cada archivo se descarga una vez por ejecución con reintentos limitados "
            "y User-Agent configurable.",
        ],
    )

    def __init__(self, client: OpenFootballClient | None = None) -> None:
        self._client = client

    def _get_client(self) -> OpenFootballClient:
        if self._client is None:
            self._client = OpenFootballClient()
        return self._client

    def health_check(self) -> dict[str, Any]:
        client = self._get_client()
        checked_at = datetime.now(UTC).isoformat()
        season = SEASONS[-1]
        competition = "en.1"
        try:
            detail = client.head(season, competition)
            return {
                "ok": True,
                "provider": self.descriptor.key,
                "checkedAt": checked_at,
                "url": detail["url"],
                "status": detail["status"],
                "contentLength": detail["contentLength"],
                "message": "OpenFootball respondió correctamente al archivo de verificación.",
            }
        except ProviderError as error:
            return {
                "ok": False,
                "provider": self.descriptor.key,
                "checkedAt": checked_at,
                "code": error.code,
                "retryable": error.retryable,
                "message": error.message,
            }

    def build_payload(
        self,
        *,
        competitions: list[str] | None = None,
        seasons: list[str] | None = None,
        include_raw: bool = True,
    ) -> IngestionPayload:
        selected_competitions = competitions or list(self.descriptor.default_competitions)
        selected_seasons = seasons or list(SEASONS)

        unknown_competitions = [key for key in selected_competitions if key not in COMPETITIONS]
        if unknown_competitions:
            raise ProviderError(
                "INVALID_COMPETITION",
                f"Competiciones no soportadas por OpenFootball: {', '.join(unknown_competitions)}. "
                f"Disponibles: {', '.join(COMPETITIONS)}.",
            )
        unknown_seasons = [season for season in selected_seasons if season not in SEASONS]
        if unknown_seasons:
            raise ProviderError(
                "INVALID_SEASON",
                f"Temporadas no soportadas por OpenFootball: {', '.join(unknown_seasons)}. "
                f"Disponibles: {', '.join(SEASONS)}.",
            )

        client = self._get_client()
        payload = IngestionPayload(provider_key=self.descriptor.key)
        seen_fixtures: set[str] = set()
        seen_teams: dict[str, str] = {}
        seasons_meta: dict[str, NormalizedSeason] = {}
        files_processed = 0
        fetch_failures = 0

        for competition_key in selected_competitions:
            spec = COMPETITIONS[competition_key]
            payload.competitions.append(
                NormalizedCompetition(
                    external_id=spec.key,
                    name=spec.name,
                    country=spec.country,
                )
            )

            for season in selected_seasons:
                season_ext_id = f"{spec.key}:{season}"
                try:
                    resource = client.fetch(season, spec.key)
                except ProviderError as error:
                    fetch_failures += 1
                    payload.issues.append(
                        IngestIssue(
                            stage="fetch",
                            code=error.code,
                            message=error.message,
                            details={"competition": spec.key, "season": season},
                            source_ref=client.url_for(season, spec.key),
                        )
                    )
                    continue

                files_processed += 1
                try:
                    parsed_file = parse_football_json(resource.text, source_url=resource.url)
                except ParseError as error:
                    payload.issues.append(
                        IngestIssue(
                            stage="parse",
                            code="PARSE_ERROR",
                            message=str(error),
                            details={"competition": spec.key, "season": season},
                            source_ref=resource.url,
                        )
                    )
                    continue

                payload.issues.extend(parsed_file.issues)
                storage_ref = (
                    save_raw_snapshot(self.descriptor.key, season, spec.key, resource)
                    if include_raw
                    else None
                )
                payload.raw_records.append(
                    RawRecordRef(
                        external_id=season_ext_id,
                        entity_type="dataset",
                        source_url=resource.url,
                        content_hash=resource.content_hash,
                        format="json",
                        storage_ref=storage_ref,
                        size_bytes=len(resource.content),
                        retrieved_at=resource.retrieved_at,
                    )
                )

                season_dates: list[date] = []
                for parsed in parsed_file.matches:
                    issue = self._validate_match(parsed, source_url=resource.url)
                    if issue is not None:
                        payload.issues.append(issue)
                        continue

                    home_id = team_external_id(spec.country_code, parsed.team1)
                    away_id = team_external_id(spec.country_code, parsed.team2)
                    if home_id == away_id:
                        payload.issues.append(
                            IngestIssue(
                                stage="validation",
                                code="SAME_TEAM",
                                message="El partido tiene el mismo equipo como local y visitante.",
                                details={"season": season, "index": parsed.raw_index},
                                source_ref=resource.url,
                            )
                        )
                        continue

                    for external_id, name in ((home_id, parsed.team1), (away_id, parsed.team2)):
                        existing_name = seen_teams.get(external_id)
                        if existing_name is None:
                            seen_teams[external_id] = name
                            payload.teams.append(
                                NormalizedTeam(
                                    external_id=external_id,
                                    name=clean_display_name(name),
                                    country=spec.country,
                                )
                            )
                        elif existing_name != name:
                            payload.issues.append(
                                IngestIssue(
                                    stage="normalization",
                                    code="TEAM_ALIAS_COLLISION",
                                    message=(
                                        f"El identificador {external_id} recibió dos nombres "
                                        "distintos; "
                                        "se conserva el primero y no se fusionan entidades "
                                        "automáticamente."
                                    ),
                                    details={"existing": existing_name, "incoming": name},
                                    source_ref=resource.url,
                                )
                            )

                    fixture_id = fixture_external_id(spec.key, season, parsed, home_id, away_id)
                    if fixture_id in seen_fixtures:
                        payload.issues.append(
                            IngestIssue(
                                stage="validation",
                                code="DUPLICATE_FIXTURE",
                                message=(
                                    "Partido duplicado dentro de la misma importación; se omite."
                                ),
                                details={"fixtureExternalId": fixture_id, "season": season},
                                source_ref=resource.url,
                            )
                        )
                        continue
                    seen_fixtures.add(fixture_id)
                    season_dates.append(parsed.match_date)

                    payload.fixtures.append(
                        NormalizedFixture(
                            external_id=fixture_id,
                            competition_external_id=spec.key,
                            season_external_id=season_ext_id,
                            home_team_external_id=home_id,
                            away_team_external_id=away_id,
                            scheduled_at=parsed.scheduled_at,
                            status="FINISHED" if parsed.has_full_time_score else "SCHEDULED",
                            home_score=parsed.home_score,
                            away_score=parsed.away_score,
                            round=parsed.round,
                            source_url=resource.url,
                            observed_at=resource.retrieved_at,
                        )
                    )

                if season_ext_id not in seasons_meta:
                    seasons_meta[season_ext_id] = NormalizedSeason(
                        external_id=season_ext_id,
                        competition_external_id=spec.key,
                        label=season_label(season),
                        start_date=min(season_dates).isoformat() if season_dates else None,
                        end_date=max(season_dates).isoformat() if season_dates else None,
                    )

        payload.seasons = list(seasons_meta.values())

        if files_processed == 0 and fetch_failures > 0:
            raise ProviderError(
                "PROVIDER_FETCH_FAILED",
                "No se pudo descargar ningún archivo de OpenFootball. "
                "Revisa la conectividad o OPENFOOTBALL_BASE_URL.",
                retryable=True,
            )
        return payload

    @staticmethod
    def _validate_match(parsed: ParsedMatch, *, source_url: str) -> IngestIssue | None:
        if parsed.home_score is None and parsed.away_score is not None:
            return IngestIssue(
                stage="validation",
                code="INCOMPLETE_SCORE",
                message="Marcador incompleto: falta el marcador local.",
                details={"index": parsed.raw_index},
                source_ref=source_url,
            )
        if parsed.home_score is not None and parsed.away_score is None:
            return IngestIssue(
                stage="validation",
                code="INCOMPLETE_SCORE",
                message="Marcador incompleto: falta el marcador visitante.",
                details={"index": parsed.raw_index},
                source_ref=source_url,
            )
        if (
            parsed.home_score is not None
            and parsed.away_score is not None
            and (
                parsed.home_score < 0
                or parsed.away_score < 0
                or parsed.home_score > MAX_REASONABLE_GOALS
                or parsed.away_score > MAX_REASONABLE_GOALS
            )
        ):
            return IngestIssue(
                stage="validation",
                code="IMPLAUSIBLE_SCORE",
                message="Marcador fuera del rango razonable (0..30).",
                details={
                    "index": parsed.raw_index,
                    "homeScore": parsed.home_score,
                    "awayScore": parsed.away_score,
                },
                source_ref=source_url,
            )
        if not 1900 <= parsed.match_date.year <= 2100:
            return IngestIssue(
                stage="validation",
                code="IMPLAUSIBLE_DATE",
                message="Fecha fuera del rango razonable (1900..2100).",
                details={"index": parsed.raw_index, "date": parsed.match_date.isoformat()},
                source_ref=source_url,
            )
        return None
