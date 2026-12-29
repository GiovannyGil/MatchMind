from __future__ import annotations

import hashlib
import re
from datetime import UTC, date, datetime
from typing import Any

from matchmind.ingestion.contracts import (
    IngestionPayload,
    IngestIssue,
    NormalizedCompetition,
    NormalizedFixture,
    NormalizedSeason,
    NormalizedTeam,
    ProviderCompetition,
    ProviderDescriptor,
    RawRecordRef,
)
from matchmind.ingestion.providers.base import IngestionProvider, ProviderError
from matchmind.ingestion.providers.openfootball.catalog import (
    CATALOG,
    CompetitionSpec,
    catalog_seasons,
)
from matchmind.ingestion.providers.openfootball.client import OpenFootballClient
from matchmind.ingestion.providers.openfootball.parser import (
    ParsedFile,
    ParsedMatch,
    ParseError,
    parse_football_json,
    parse_football_txt,
)
from matchmind.ingestion.storage.raw import save_raw_snapshot
from matchmind.normalization.text import clean_display_name, slugify_identifier

COMPETITIONS = CATALOG
SEASONS: list[str] = catalog_seasons()

MAX_REASONABLE_GOALS = 30
_TEAM_COUNTRY_SUFFIX_RE = re.compile(r"^(?P<name>.+?)\s+\((?P<code>[A-Za-z]{3})\)$")

COUNTRY_NAMES: dict[str, str] = {
    "ARG": "Argentina",
    "BOL": "Bolivia",
    "BRA": "Brasil",
    "CHI": "Chile",
    "COL": "Colombia",
    "ECU": "Ecuador",
    "MEX": "México",
    "PAR": "Paraguay",
    "PER": "Perú",
    "URU": "Uruguay",
    "VEN": "Venezuela",
    "ENG": "Inglaterra",
    "ESP": "España",
    "ITA": "Italia",
    "GER": "Alemania",
    "FRA": "Francia",
    "NED": "Países Bajos",
    "POR": "Portugal",
    "BEL": "Bélgica",
    "SCO": "Escocia",
    "WAL": "Gales",
    "IRL": "Irlanda",
    "NIR": "Irlanda del Norte",
    "AUT": "Austria",
    "SUI": "Suiza",
    "GRE": "Grecia",
    "TUR": "Turquía",
    "CRO": "Croacia",
    "SRB": "Serbia",
    "CZE": "Chequia",
    "DEN": "Dinamarca",
    "NOR": "Noruega",
    "SWE": "Suecia",
    "POL": "Polonia",
    "UKR": "Ucrania",
    "RUS": "Rusia",
    "ISR": "Israel",
    "KAZ": "Kazajistán",
    "AZE": "Azerbaiyán",
    "BUL": "Bulgaria",
    "ROU": "Rumanía",
    "HUN": "Hungría",
    "SVK": "Eslovaquia",
    "SVN": "Eslovenia",
    "CYP": "Chipre",
    "FIN": "Finlandia",
    "ISL": "Islandia",
    "BIH": "Bosnia y Herzegovina",
    "ALB": "Albania",
    "MDA": "Moldavia",
    "BLR": "Bielorrusia",
    "LUX": "Luxemburgo",
    "GEO": "Georgia",
    "ARM": "Armenia",
    "MLT": "Malta",
    "LVA": "Letonia",
    "LTU": "Lituania",
    "EST": "Estonia",
    "MKD": "Macedonia del Norte",
    "KOS": "Kosovo",
    "MNE": "Montenegro",
    "FAR": "Islas Feroe",
    "GIB": "Gibraltar",
    "AND": "Andorra",
    "SMR": "San Marino",
}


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


def _team_identity(
    raw_name: str, spec: CompetitionSpec
) -> tuple[str, str, str | None]:
    """Devuelve (externalId, nombreLimpio, país) para un nombre de equipo.

    En competiciones internacionales OpenFootball añade el país como sufijo,
    p. ej. ``Arsenal FC (ENG)``. Se usa ese código para que el equipo enlace con
    su identidad doméstica cuando el nombre coincide, sin alterar los IDs de
    las competiciones domésticas ya importadas.
    """
    candidate = " ".join(raw_name.split())
    suffix = _TEAM_COUNTRY_SUFFIX_RE.match(candidate)
    if suffix:
        code = suffix.group("code").upper()
        base_name = suffix.group("name").strip()
        country_code = code.lower()
        country = COUNTRY_NAMES.get(code, code)
        return (
            team_external_id(country_code, base_name),
            clean_display_name(base_name),
            country,
        )
    return (
        team_external_id(spec.country_code, candidate),
        clean_display_name(candidate),
        spec.country,
    )


class OpenFootballProvider(IngestionProvider):
    descriptor = ProviderDescriptor(
        key="openfootball",
        name="OpenFootball (football.json + Football.TXT)",
        kind="open_dataset",
        description=(
            "Calendarios y resultados históricos de competiciones de fútbol en archivos "
            "públicos JSON y Football.TXT de OpenFootball. Cubre ligas y copas de "
            "Colombia, Brasil, Argentina, México, España, Italia e Inglaterra, además de "
            "UEFA Champions League, Europa League, Conference League, CONMEBOL "
            "Libertadores y Sudamericana en las temporadas disponibles en la fuente."
        ),
        homepage_url="https://github.com/openfootball",
        license_name="CC0-1.0 (Creative Commons Zero)",
        license_url="https://creativecommons.org/publicdomain/zero/1.0/",
        terms_url="https://github.com/openfootball/football.json",
        decision="APPROVED",
        commercial_use_allowed=True,
        ml_training_allowed=True,
        redistribution_allowed=True,
        coverage=[
            "Inglaterra: Premier League, Championship, League One, League Two, "
            "National League, FA Cup, EFL Cup",
            "España: LaLiga, Segunda División, Copa del Rey",
            "Italia: Serie A, Serie B, Serie C (3 grupos 2024-25), Coppa Italia",
            "México: Liga MX, Liga de Expansión MX",
            "Brasil: Brasileirão Serie A, Serie B, Copa do Brasil",
            "Argentina: Primera División, Copa Argentina",
            "Colombia: Categoría Primera A",
            "UEFA: Champions League, Europa League, Conference League",
            "CONMEBOL: Libertadores, Sudamericana",
        ],
        available_competitions=list(CATALOG.keys()),
        competition_catalog=[
            ProviderCompetition(
                key=spec.key,
                name=spec.name,
                country=spec.country,
                type=spec.type,
                seasons=list(spec.sources.keys()),
            )
            for spec in CATALOG.values()
        ],
        default_competitions=["en.1"],
        seasons=SEASONS,
        requires_credentials=False,
        configured=True,
        fields_available=[
            "competición",
            "temporada",
            "jornada/fase",
            "fecha",
            "hora (cuando existe)",
            "equipo local",
            "equipo visitante",
            "marcador final (90 minutos cuando la fuente lo separa)",
            "marcador al descanso (cuando existe)",
            "sede (solo Football.TXT, cuando existe)",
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
            "Todos los recursos pertenecen a la organización OpenFootball en GitHub "
            "(football.json, south-america, champions-league, england, espana, italy, "
            "world.more y world) bajo licencia CC0-1.0.",
            "No se scrapea HTML: se descargan archivos públicos JSON o Football.TXT.",
            "La fuente no informa zona horaria; la hora del archivo se conserva como UTC "
            "sin conversión (aproximación documentada).",
            "En Football.TXT los penales no se usan como goles: se prefiere el marcador "
            "de 90 minutos entre paréntesis y se omite un partido si solo hay penales.",
            "Los equipos de competiciones internacionales con sufijo de país, "
            "p. ej. Arsenal FC (ENG), comparten identidad con su liga doméstica cuando "
            "el nombre normalizado coincide.",
            "Huecos conocidos de la fuente: no hay Copa Colombia ni Copa MX en los "
            "repositorios revisados; faltan temporadas recientes de algunas copas y de "
            "UEFA Europa League/Conference League 2025-26; Copa do Brasil solo está "
            "para 2023 y 2025; Copa Argentina solo para 2023; National League solo "
            "tiene partidos en 2024-25 y 2025-26; Serie C solo está para 2024-25.",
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
        spec = CATALOG["en.1"]
        season = next(reversed(spec.sources))
        source = spec.sources[season]
        try:
            detail = client.head(source)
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
        selected_seasons = seasons

        unknown_competitions = [key for key in selected_competitions if key not in CATALOG]
        if unknown_competitions:
            raise ProviderError(
                "INVALID_COMPETITION",
                f"Competiciones no soportadas por OpenFootball: "
                f"{', '.join(unknown_competitions)}. Disponibles: {', '.join(CATALOG)}.",
            )
        if selected_seasons is not None:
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
        attempted = 0

        for competition_key in selected_competitions:
            spec = CATALOG[competition_key]
            if selected_seasons is None:
                season_keys = list(spec.sources.keys())
            else:
                selected_set = set(selected_seasons)
                season_keys = [s for s in spec.sources if s in selected_set]
            if not season_keys:
                continue

            payload.competitions.append(
                NormalizedCompetition(
                    external_id=spec.key,
                    name=spec.name,
                    country=spec.country,
                    type=spec.type,
                )
            )

            for season in season_keys:
                source = spec.sources[season]
                season_ext_id = f"{spec.key}:{season}"
                attempted += 1
                try:
                    resource = client.fetch(source)
                except ProviderError as error:
                    fetch_failures += 1
                    payload.issues.append(
                        IngestIssue(
                            stage="fetch",
                            code=error.code,
                            message=error.message,
                            details={"competition": spec.key, "season": season},
                            source_ref=client.url_for(source),
                        )
                    )
                    continue

                files_processed += 1
                try:
                    parsed_file: ParsedFile
                    if source.format == "json":
                        parsed_file = parse_football_json(
                            resource.text, source_url=resource.url
                        )
                    else:
                        parsed_file = parse_football_txt(
                            resource.text,
                            season=season,
                            source_url=resource.url,
                        )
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
                    save_raw_snapshot(
                        self.descriptor.key,
                        season,
                        spec.key,
                        resource,
                        extension=source.format,
                    )
                    if include_raw
                    else None
                )
                payload.raw_records.append(
                    RawRecordRef(
                        external_id=season_ext_id,
                        entity_type="dataset",
                        source_url=resource.url,
                        content_hash=resource.content_hash,
                        format=source.format,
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

                    home_id, home_name, home_country = _team_identity(parsed.team1, spec)
                    away_id, away_name, away_country = _team_identity(parsed.team2, spec)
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

                    for external_id, display, country in (
                        (home_id, home_name, home_country),
                        (away_id, away_name, away_country),
                    ):
                        existing_name = seen_teams.get(external_id)
                        if existing_name is None:
                            seen_teams[external_id] = display
                            payload.teams.append(
                                NormalizedTeam(
                                    external_id=external_id,
                                    name=display,
                                    country=country,
                                )
                            )
                        elif existing_name != display:
                            payload.issues.append(
                                IngestIssue(
                                    stage="normalization",
                                    code="TEAM_ALIAS_COLLISION",
                                    message=(
                                        f"El identificador {external_id} recibió dos nombres "
                                        "distintos; se conserva el primero y no se fusionan "
                                        "entidades automáticamente."
                                    ),
                                    details={"existing": existing_name, "incoming": display},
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

        if attempted == 0:
            raise ProviderError(
                "NO_RESOURCES",
                "No hay archivos disponibles para la combinación de competiciones y "
                "temporadas solicitada.",
                retryable=False,
            )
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
