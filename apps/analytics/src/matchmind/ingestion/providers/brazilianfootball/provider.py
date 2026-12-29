from __future__ import annotations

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
from matchmind.ingestion.providers.brazilianfootball.catalog import (
    BASE_URLS,
    CATALOG,
    SEASONS,
)
from matchmind.ingestion.providers.brazilianfootball.parser import (
    BrazilianFootballParseError,
    ParsedBrazilianMatch,
    parse_cdb_json,
)
from matchmind.ingestion.providers.openfootball.catalog import CATALOG as OPENFOOTBALL_CATALOG
from matchmind.ingestion.providers.openfootball.client import OpenFootballClient
from matchmind.ingestion.storage.raw import save_raw_snapshot
from matchmind.normalization.text import slugify_identifier

MAX_REASONABLE_GOALS = 30


class BrazilianFootballProvider(IngestionProvider):
    descriptor = ProviderDescriptor(
        key="brazilianfootball_data",
        name="BrazilianFootball/Data (Copa do Brasil reciente)",
        kind="open_dataset",
        description=(
            "Resultados recientes de la Copa do Brasil tomados de los JSON públicos del "
            "repositorio BrazilianFootball/Data en GitHub. Complementa las temporadas "
            "2024 y 2026 ausentes en OpenFootball."
        ),
        homepage_url="https://github.com/BrazilianFootball/Data",
        license_name="CC BY 4.0 (datos) / MIT (código) — atribución requerida",
        license_url="https://creativecommons.org/licenses/by/4.0/",
        terms_url="https://github.com/BrazilianFootball/Data",
        decision="APPROVED",
        commercial_use_allowed=True,
        ml_training_allowed=True,
        redistribution_allowed=True,
        coverage=["Brasil: Copa do Brasil 2024 y 2026"],
        available_competitions=list(CATALOG.keys()),
        competition_catalog=[
            ProviderCompetition(
                key=spec.key,
                name=OPENFOOTBALL_CATALOG[spec.key].name,
                country=OPENFOOTBALL_CATALOG[spec.key].country,
                type=OPENFOOTBALL_CATALOG[spec.key].type,
                seasons=list(spec.sources.keys()),
            )
            for spec in CATALOG.values()
        ],
        default_competitions=["br.cup"],
        seasons=SEASONS,
        requires_credentials=False,
        configured=True,
        fields_available=[
            "competición",
            "temporada",
            "fecha y hora UTC (convertida desde America/Sao_Paulo, UTC-3)",
            "equipo local",
            "equipo visitante",
            "marcador final",
            "sede (no se persiste como campo propio)",
        ],
        fields_not_available=[
            "ronda/fase",
            "tanda de penales y marcador tras prórroga",
            "lesiones",
            "sanciones",
            "cuotas y mercados",
            "xG",
            "estadísticas individuales de jugadores",
            "fecha de publicación",
        ],
        notes=[
            "Solo importa las temporadas 2024 y 2026 de Copa do Brasil, ausentes en "
            "OpenFootball, para no duplicar la temporada 2025 ya importada.",
            "Atribución obligatoria (CC BY 4.0 de los datos): BrazilianFootball/Data "
            "(https://github.com/BrazilianFootball/Data).",
            "Los nombres 'Equipo / UF' se normalizan a 'Equipo UF' para enlazar con los "
            "equipos brasileños ya existentes cuando coinciden.",
            "La fuente no separa la tanda de penales: los empates se conservan con el "
            "marcador publicado.",
            "Las fechas y horas locales de Brasil se convierten a UTC usando el horario "
            "de Brasilia (UTC-3, sin horario de verano desde 2019).",
            "Identificador estable por partido: "
            "fixture:brazilianfootball:br.cup:{temporada}:{gameCode}.",
        ],
    )

    def __init__(self, client: OpenFootballClient | None = None) -> None:
        self._client = client

    def _get_client(self) -> OpenFootballClient:
        if self._client is None:
            self._client = OpenFootballClient(
                base_urls=BASE_URLS,
                provider_label="BrazilianFootball/Data",
            )
        return self._client

    def health_check(self) -> dict[str, Any]:
        client = self._get_client()
        checked_at = datetime.now(UTC).isoformat()
        spec = CATALOG["br.cup"]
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
                "message": (
                    "BrazilianFootball/Data respondió correctamente al archivo de verificación."
                ),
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
        unknown_competitions = [key for key in selected_competitions if key not in CATALOG]
        if unknown_competitions:
            raise ProviderError(
                "INVALID_COMPETITION",
                f"Competiciones no soportadas por BrazilianFootball/Data: "
                f"{', '.join(unknown_competitions)}. Disponibles: {', '.join(CATALOG)}.",
            )
        if seasons is not None:
            unknown_seasons = [season for season in seasons if season not in SEASONS]
            if unknown_seasons:
                raise ProviderError(
                    "INVALID_SEASON",
                    f"Temporadas no soportadas por BrazilianFootball/Data: "
                    f"{', '.join(unknown_seasons)}. Disponibles: {', '.join(SEASONS)}.",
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
            base_spec = OPENFOOTBALL_CATALOG[spec.key]
            if seasons is None:
                season_keys = list(spec.sources.keys())
            else:
                selected_set = set(seasons)
                season_keys = [s for s in spec.sources if s in selected_set]
            if not season_keys:
                continue

            payload.competitions.append(
                NormalizedCompetition(
                    external_id=base_spec.key,
                    name=base_spec.name,
                    country=base_spec.country,
                    type=base_spec.type,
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
                    parsed_matches, parse_issues = parse_cdb_json(
                        resource.text, source_url=resource.url
                    )
                except BrazilianFootballParseError as error:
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
                payload.issues.extend(parse_issues)
                storage_ref = (
                    save_raw_snapshot(
                        self.descriptor.key,
                        season,
                        spec.key,
                        resource,
                        extension="json",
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
                        format="json",
                        storage_ref=storage_ref,
                        size_bytes=len(resource.content),
                        retrieved_at=resource.retrieved_at,
                    )
                )

                season_dates: list[date] = []
                for parsed in parsed_matches:
                    issue = self._validate_match(parsed, source_url=resource.url)
                    if issue is not None:
                        payload.issues.append(
                            issue.model_copy(
                                update={
                                    "details": {
                                        **issue.details,
                                        "competition": spec.key,
                                        "season": season,
                                        "gameCode": parsed.game_code,
                                    }
                                }
                            )
                        )
                        continue
                    home_id, home_name = self._team_identity(parsed.home_name)
                    away_id, away_name = self._team_identity(parsed.away_name)
                    if home_id == away_id:
                        payload.issues.append(
                            IngestIssue(
                                stage="validation",
                                code="SAME_TEAM",
                                message="El partido tiene el mismo equipo como local y visitante.",
                                details={
                                    "competition": spec.key,
                                    "season": season,
                                    "gameCode": parsed.game_code,
                                },
                                source_ref=resource.url,
                            )
                        )
                        continue
                    for external_id, display in ((home_id, home_name), (away_id, away_name)):
                        existing_name = seen_teams.get(external_id)
                        if existing_name is None:
                            seen_teams[external_id] = display
                            payload.teams.append(
                                NormalizedTeam(
                                    external_id=external_id,
                                    name=display,
                                    country=base_spec.country,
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
                    fixture_id = (
                        f"fixture:brazilianfootball:{spec.key}:{season}:"
                        f"{slugify_identifier(parsed.game_code)}"
                    )
                    if fixture_id in seen_fixtures:
                        payload.issues.append(
                            IngestIssue(
                                stage="validation",
                                code="DUPLICATE_FIXTURE",
                                message=(
                                    "Partido duplicado dentro de la misma importación; se omite."
                                ),
                                details={
                                    "fixtureExternalId": fixture_id,
                                    "competition": spec.key,
                                    "season": season,
                                },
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
                            status="FINISHED",
                            home_score=parsed.home_score,
                            away_score=parsed.away_score,
                            round=None,
                            source_url=resource.url,
                            observed_at=resource.retrieved_at,
                        )
                    )
                if season_ext_id not in seasons_meta:
                    seasons_meta[season_ext_id] = NormalizedSeason(
                        external_id=season_ext_id,
                        competition_external_id=spec.key,
                        label=season,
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
                "No se pudo descargar ningún archivo de BrazilianFootball/Data. "
                "Revisa la conectividad.",
                retryable=True,
            )
        return payload

    @staticmethod
    def _team_identity(raw_name: str) -> tuple[str, str]:
        display = " ".join(raw_name.split())
        return f"team:bra:{slugify_identifier(display)}", display

    @staticmethod
    def _validate_match(
        parsed: ParsedBrazilianMatch, *, source_url: str
    ) -> IngestIssue | None:
        if (
            parsed.home_score < 0
            or parsed.away_score < 0
            or parsed.home_score > MAX_REASONABLE_GOALS
            or parsed.away_score > MAX_REASONABLE_GOALS
        ):
            return IngestIssue(
                stage="validation",
                code="IMPLAUSIBLE_SCORE",
                message="Marcador fuera del rango razonable (0..30).",
                details={
                    "gameCode": parsed.game_code,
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
                details={"gameCode": parsed.game_code, "date": parsed.match_date.isoformat()},
                source_ref=source_url,
            )
        return None
