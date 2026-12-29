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
from matchmind.ingestion.providers.espn.catalog import (
    ESPN_CATALOG,
    SEASONS,
    season_for_date,
    season_label,
    season_years,
)
from matchmind.ingestion.providers.espn.client import EspnClient
from matchmind.ingestion.providers.espn.parser import (
    EspnParseError,
    ParsedEspnEvent,
    parse_espn_scoreboard,
)
from matchmind.ingestion.providers.openfootball.catalog import CATALOG, CompetitionSpec
from matchmind.ingestion.providers.openfootball.client import FetchedResource
from matchmind.ingestion.storage.raw import save_raw_snapshot
from matchmind.normalization.text import clean_display_name, slugify_identifier

MAX_REASONABLE_GOALS = 30


class EspnPublicProvider(IngestionProvider):
    descriptor = ProviderDescriptor(
        key="espn_public",
        name="ESPN Public Scoreboard (complemento reciente)",
        kind="public_api",
        description=(
            "Complemento de temporadas recientes ausentes en OpenFootball usando los "
            "marcadores públicos JSON de ESPN. Cubre las temporadas faltantes de ligas y "
            "copas de Inglaterra, España, Italia, México, Brasil, Argentina y Colombia, "
            "además de UEFA Champions/Europa/Conference League y CONMEBOL Sudamericana."
        ),
        homepage_url="https://www.espn.com/soccer/",
        license_name=(
            "Uso público de ESPN no documentado como licencia abierta (pendiente de revisión)"
        ),
        license_url="https://www.espn.com/terms-of-use",
        terms_url="https://www.espn.com/terms-of-use",
        decision="NEEDS_REVIEW",
        commercial_use_allowed=False,
        ml_training_allowed=False,
        redistribution_allowed=False,
        coverage=[
            "Inglaterra: League One, League Two, National League, FA Cup, EFL Cup",
            "España: Segunda División, Copa del Rey",
            "Italia: Serie B, Coppa Italia",
            "México: Liga MX, Liga de Expansión MX",
            "Brasil: Brasileirão Série B",
            "Argentina: Primera División, Copa Argentina",
            "Colombia: Categoría Primera A",
            "UEFA: Champions League, Europa League, Conference League",
            "CONMEBOL: Sudamericana",
        ],
        available_competitions=list(ESPN_CATALOG.keys()),
        competition_catalog=[
            ProviderCompetition(
                key=spec.key,
                name=CATALOG[spec.key].name,
                country=CATALOG[spec.key].country,
                type=CATALOG[spec.key].type,
                seasons=list(spec.seasons),
            )
            for spec in ESPN_CATALOG.values()
        ],
        default_competitions=["mx.1", "co.1", "ar.1"],
        seasons=SEASONS,
        requires_credentials=False,
        configured=True,
        fields_available=[
            "competición",
            "temporada",
            "fecha y hora UTC",
            "equipo local",
            "equipo visitante",
            "marcador final (90/120 minutos, sin tanda de penales)",
            "estado (programado/finalizado)",
            "fase o ronda (cuando ESPN la expone)",
            "sede (no se persiste como campo propio)",
        ],
        fields_not_available=[
            "lesiones",
            "sanciones",
            "alineaciones",
            "cuotas y mercados (no se importan)",
            "xG",
            "tiros, posesión y eventos",
            "estadísticas individuales de jugadores",
            "fecha de publicación",
        ],
        notes=[
            "Solo se importan temporadas ausentes del catálogo OpenFootball para evitar "
            "partidos duplicados; no se reemplazan temporadas ya presentes.",
            "Los identificadores son estables dentro del proveedor: "
            "fixture:espn:{competición}:{eventId} y team:espn:{teamId}.",
            "Los horarios de ESPN son UTC; el marcador de partidos con penales excluye "
            "la tanda y conserva el resultado tras 90/120 minutos.",
            "Los partidos aplazados, cancelados, abandonados o suspendidos se omiten "
            "y quedan registrados como incidencias de la ejecución.",
            "Endpoint público no oficial de ESPN: puede cambiar sin aviso. La licencia y "
            "condiciones de uso no están aprobadas para uso comercial ni entrenamiento ML "
            "hasta revisión legal; el proveedor queda en estado NEEDS_REVIEW.",
            "Los equipos de competiciones internacionales no traen país en el marcador; "
            "se guardan sin país para no inventar la nacionalidad.",
        ],
    )

    def __init__(self, client: EspnClient | None = None) -> None:
        self._client = client

    def _get_client(self) -> EspnClient:
        if self._client is None:
            self._client = EspnClient()
        return self._client

    def health_check(self) -> dict[str, Any]:
        client = self._get_client()
        checked_at = datetime.now(UTC).isoformat()
        try:
            detail = client.check("mex.1", 2026)
            return {
                "ok": True,
                "provider": self.descriptor.key,
                "checkedAt": checked_at,
                "url": detail["url"],
                "status": detail["status"],
                "contentLength": detail["contentLength"],
                "message": "ESPN respondió correctamente al marcador de verificación.",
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
        unknown_competitions = [key for key in selected_competitions if key not in ESPN_CATALOG]
        if unknown_competitions:
            raise ProviderError(
                "INVALID_COMPETITION",
                f"Competiciones no soportadas por ESPN: "
                f"{', '.join(unknown_competitions)}. Disponibles: {', '.join(ESPN_CATALOG)}.",
            )
        if seasons is not None:
            unknown_seasons = [season for season in seasons if season not in SEASONS]
            if unknown_seasons:
                raise ProviderError(
                    "INVALID_SEASON",
                    f"Temporadas no soportadas por ESPN: {', '.join(unknown_seasons)}. "
                    f"Disponibles: {', '.join(SEASONS)}.",
                )

        client = self._get_client()
        payload = IngestionPayload(provider_key=self.descriptor.key)
        seen_fixtures: set[str] = set()
        seen_teams: dict[str, str] = {}
        season_dates: dict[str, list[date]] = {}
        season_meta: dict[str, tuple[str, str]] = {}
        files_processed = 0
        fetch_failures = 0
        parse_failures = 0
        attempted = 0

        for competition_key in selected_competitions:
            spec = ESPN_CATALOG[competition_key]
            base_spec = CATALOG[competition_key]
            if seasons is None:
                season_keys = list(spec.seasons)
            else:
                selected_set = set(seasons)
                season_keys = [s for s in spec.seasons if s in selected_set]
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
                season_ext_id = f"{spec.key}:{season}"
                season_meta[season_ext_id] = (spec.key, season_label(season))
                season_dates.setdefault(season_ext_id, [])

            years = sorted(
                {year for season in season_keys for year in season_years(season, spec.mode)}
            )
            events: dict[str, tuple[ParsedEspnEvent, FetchedResource]] = {}
            for year in years:
                attempted += 1
                try:
                    resource = client.fetch_year(spec.slug, year)
                except ProviderError as error:
                    fetch_failures += 1
                    payload.issues.append(
                        IngestIssue(
                            stage="fetch",
                            code=error.code,
                            message=error.message,
                            details={"competition": spec.key, "year": year},
                            source_ref=client.url_for(spec.slug, year),
                        )
                    )
                    continue
                try:
                    parsed_events = parse_espn_scoreboard(resource.text)
                except EspnParseError as error:
                    parse_failures += 1
                    payload.issues.append(
                        IngestIssue(
                            stage="parse",
                            code="PARSE_ERROR",
                            message=str(error),
                            details={"competition": spec.key, "year": year},
                            source_ref=resource.url,
                        )
                    )
                    continue
                files_processed += 1
                storage_ref = (
                    save_raw_snapshot(
                        self.descriptor.key,
                        str(year),
                        spec.key,
                        resource,
                        extension="json",
                    )
                    if include_raw
                    else None
                )
                payload.raw_records.append(
                    RawRecordRef(
                        external_id=f"{spec.key}:{year}",
                        entity_type="dataset",
                        source_url=resource.url,
                        content_hash=resource.content_hash,
                        format="json",
                        storage_ref=storage_ref,
                        size_bytes=len(resource.content),
                        retrieved_at=resource.retrieved_at,
                    )
                )
                for event in parsed_events:
                    if event.event_id not in events:
                        events[event.event_id] = (event, resource)

            selected_seasons = set(season_keys)
            for event, resource in events.values():
                month = event.scheduled_at.month
                season = season_for_date(spec.mode, event.scheduled_at.year, month)
                if season not in selected_seasons:
                    continue
                season_ext_id = f"{spec.key}:{season}"
                season_dates[season_ext_id].append(event.scheduled_at.date())

                if event.status == "SKIPPED":
                    payload.issues.append(
                        IngestIssue(
                            stage="validation",
                            code=event.skip_code or "MATCH_NOT_PLAYED",
                            message=event.skip_message or "Partido no disputado; se omite.",
                            details={
                                "competition": spec.key,
                                "season": season,
                                "eventId": event.event_id,
                            },
                            source_ref=resource.url,
                        )
                    )
                    continue

                issue = self._validate_event(event, source_url=resource.url)
                if issue is not None:
                    payload.issues.append(
                        issue.model_copy(
                            update={
                                "details": {
                                    **issue.details,
                                    "competition": spec.key,
                                    "season": season,
                                    "eventId": event.event_id,
                                }
                            }
                        )
                    )
                    continue

                home_id, home_name, home_country = self._team_identity(
                    base_spec, event.home_team_id, event.home_name
                )
                away_id, away_name, away_country = self._team_identity(
                    base_spec, event.away_team_id, event.away_name
                )
                if home_id == away_id:
                    payload.issues.append(
                        IngestIssue(
                            stage="validation",
                            code="SAME_TEAM",
                            message="El partido tiene el mismo equipo como local y visitante.",
                            details={
                                "competition": spec.key,
                                "season": season,
                                "eventId": event.event_id,
                            },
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

                fixture_id = f"fixture:espn:{spec.key}:{event.event_id}"
                if fixture_id in seen_fixtures:
                    payload.issues.append(
                        IngestIssue(
                            stage="validation",
                            code="DUPLICATE_FIXTURE",
                            message="Partido duplicado dentro de la misma importación; se omite.",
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

                payload.fixtures.append(
                    NormalizedFixture(
                        external_id=fixture_id,
                        competition_external_id=spec.key,
                        season_external_id=season_ext_id,
                        home_team_external_id=home_id,
                        away_team_external_id=away_id,
                        scheduled_at=event.scheduled_at,
                        status=event.status,
                        home_score=event.home_score if event.status == "FINISHED" else None,
                        away_score=event.away_score if event.status == "FINISHED" else None,
                        round=event.round,
                        source_url=resource.url,
                        observed_at=resource.retrieved_at,
                    )
                )

        payload.seasons = [
            NormalizedSeason(
                external_id=season_ext_id,
                competition_external_id=competition_key,
                label=label,
                start_date=min(dates).isoformat() if dates else None,
                end_date=max(dates).isoformat() if dates else None,
            )
            for season_ext_id, (competition_key, label) in season_meta.items()
            for dates in [season_dates.get(season_ext_id, [])]
        ]

        if attempted == 0:
            raise ProviderError(
                "NO_RESOURCES",
                "No hay consultas disponibles para la combinación de competiciones y "
                "temporadas solicitada.",
                retryable=False,
            )
        if files_processed == 0 and fetch_failures > 0:
            raise ProviderError(
                "PROVIDER_FETCH_FAILED",
                "No se pudo descargar ninguna respuesta de ESPN. Revisa la conectividad "
                "o ESPN_BASE_URL.",
                retryable=True,
            )
        if files_processed == 0 and parse_failures > 0:
            raise ProviderError(
                "PROVIDER_PARSE_FAILED",
                "Ninguna respuesta de ESPN pudo interpretarse como JSON válido.",
                retryable=False,
            )
        return payload

    @staticmethod
    def _team_identity(
        spec: CompetitionSpec, team_id: str | None, raw_name: str
    ) -> tuple[str, str, str | None]:
        display = clean_display_name(raw_name)
        identifier = (
            f"team:espn:{team_id}"
            if team_id
            else f"team:espn:{slugify_identifier(raw_name)}"
        )
        country = spec.country if spec.type != "INTERNATIONAL" else None
        return identifier, display, country

    @staticmethod
    def _validate_event(event: ParsedEspnEvent, *, source_url: str) -> IngestIssue | None:
        if event.status == "FINISHED":
            if event.home_score is None and event.away_score is not None:
                return IngestIssue(
                    stage="validation",
                    code="INCOMPLETE_SCORE",
                    message="Marcador incompleto: falta el marcador local.",
                    details={"eventId": event.event_id},
                    source_ref=source_url,
                )
            if event.home_score is not None and event.away_score is None:
                return IngestIssue(
                    stage="validation",
                    code="INCOMPLETE_SCORE",
                    message="Marcador incompleto: falta el marcador visitante.",
                    details={"eventId": event.event_id},
                    source_ref=source_url,
                )
            if event.home_score is None or event.away_score is None:
                return IngestIssue(
                    stage="validation",
                    code="MISSING_SCORE",
                    message="Partido finalizado sin marcador completo en ESPN.",
                    details={"eventId": event.event_id},
                    source_ref=source_url,
                )
            if (
                event.home_score < 0
                or event.away_score < 0
                or event.home_score > MAX_REASONABLE_GOALS
                or event.away_score > MAX_REASONABLE_GOALS
            ):
                return IngestIssue(
                    stage="validation",
                    code="IMPLAUSIBLE_SCORE",
                    message="Marcador fuera del rango razonable (0..30).",
                    details={
                        "eventId": event.event_id,
                        "homeScore": event.home_score,
                        "awayScore": event.away_score,
                    },
                    source_ref=source_url,
                )
        elif event.home_score is not None or event.away_score is not None:
            return IngestIssue(
                stage="validation",
                code="UNEXPECTED_SCORE",
                message="Partido programado con marcador en ESPN; se omite.",
                details={"eventId": event.event_id},
                source_ref=source_url,
            )
        if not 1900 <= event.scheduled_at.year <= 2100:
            return IngestIssue(
                stage="validation",
                code="IMPLAUSIBLE_DATE",
                message="Fecha fuera del rango razonable (1900..2100).",
                details={"eventId": event.event_id, "date": event.scheduled_at.isoformat()},
                source_ref=source_url,
            )
        return None
