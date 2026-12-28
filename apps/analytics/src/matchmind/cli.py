from __future__ import annotations

import argparse
import contextlib
import json
import sys
import time
from datetime import UTC, datetime
from typing import Any

from matchmind.api_client import ApiClient, ApiClientError
from matchmind.ingestion.contracts import IngestionPayload, IngestionSummary
from matchmind.ingestion.providers import ProviderError, get_provider, list_providers
from matchmind.ingestion.providers.openfootball.provider import SEASONS


def _print_json(data: Any) -> None:
    print(json.dumps(data, ensure_ascii=False, indent=2, default=str))


def _split_csv(value: str | None) -> list[str] | None:
    if value is None or value.strip() == "":
        return None
    return [item.strip() for item in value.split(",") if item.strip()]


def _summarize_payload(
    payload: IngestionPayload,
    *,
    mode: str,
    files_processed: int,
    duration_ms: int,
) -> IngestionSummary:
    finished = sum(1 for fixture in payload.fixtures if fixture.status == "FINISHED")
    scheduled = len(payload.fixtures) - finished
    samples: list[dict[str, str]] = []
    for issue in payload.issues[:10]:
        samples.append({"stage": issue.stage, "code": issue.code, "message": issue.message})
    return IngestionSummary(
        provider=payload.provider_key,
        mode=mode,
        files_processed=files_processed,
        competitions=len(payload.competitions),
        seasons=len(payload.seasons),
        teams=len(payload.teams),
        matches_read=len(payload.fixtures) + len(payload.issues),
        matches_finished=finished,
        matches_scheduled=scheduled,
        issues=len(payload.issues),
        issue_samples=samples,
        duration_ms=duration_ms,
        observed_at=datetime.now(UTC),
    )


def _command_providers(_: argparse.Namespace) -> int:
    descriptors = []
    for provider in list_providers():
        descriptor = provider.descriptor
        descriptors.append(descriptor.model_dump(mode="json"))
    _print_json({"providers": descriptors})
    return 0


def _command_check(args: argparse.Namespace) -> int:
    try:
        provider = get_provider(args.provider)
        result = provider.health_check()
    except ProviderError as error:
        _print_json(
            {"ok": False, "provider": args.provider, "code": error.code, "message": error.message}
        )
        return 1
    _print_json(result)
    return 0 if bool(result.get("ok")) else 1


def _safe_fail(
    api: ApiClient, run_id: str | None, code: str, message: str, retryable: bool
) -> None:
    if not run_id:
        return
    with contextlib.suppress(ApiClientError):
        api.post(
            f"internal/ingestion/runs/{run_id}/fail",
            json_body={"code": code, "message": message[:2000], "retryable": retryable},
            internal=True,
        )


def _command_ingest(args: argparse.Namespace) -> int:
    started = time.monotonic()
    run_id: str | None = args.run_id
    api: ApiClient | None = None
    try:
        provider = get_provider(args.provider)
        competitions: list[str] | None
        if args.all_competitions:
            competitions = list(provider.descriptor.available_competitions)
        else:
            competitions = _split_csv(args.competition)

        seasons = list(SEASONS) if args.all_seasons else (_split_csv(args.seasons) or list(SEASONS))
        payload = provider.build_payload(
            competitions=competitions,
            seasons=seasons,
            include_raw=not args.dry_run,
        )
        duration_ms = int((time.monotonic() - started) * 1000)
        mode = "DRY_RUN" if args.dry_run else "FULL"
        summary = _summarize_payload(
            payload,
            mode=mode,
            files_processed=len(payload.raw_records),
            duration_ms=duration_ms,
        )

        if args.dry_run:
            if run_id:
                api = ApiClient()
                updated = api.post(
                    f"internal/ingestion/runs/{run_id}/dry-run",
                    json_body=summary.model_dump(mode="json", by_alias=True),
                    internal=True,
                )
                if isinstance(updated, dict) and isinstance(updated.get("id"), str):
                    summary.run_id = updated["id"]
            _print_json(summary.model_dump(mode="json", by_alias=True))
            return 0

        api = ApiClient()
        response = api.post(
            "internal/ingestion/imports",
            json_body={
                "runId": run_id,
                "payload": payload.model_dump(mode="json", by_alias=True),
            },
            internal=True,
        )
        if isinstance(response, dict):
            summary.run_id = str(response.get("runId", "")) or None
            summary.records_inserted = int(response.get("recordsInserted", 0))
            summary.records_updated = int(response.get("recordsUpdated", 0))
            summary.records_skipped = int(response.get("recordsSkipped", 0))
            summary.records_failed = int(response.get("recordsFailed", summary.issues))
        _print_json(summary.model_dump(mode="json", by_alias=True))
        return 0
    except ProviderError as error:
        if api is None and run_id:
            api = ApiClient()
        if api is not None:
            _safe_fail(api, run_id, error.code, error.message, error.retryable)
        _print_json(
            {
                "status": "FAILED",
                "provider": args.provider,
                "runId": run_id,
                "code": error.code,
                "message": error.message,
                "retryable": error.retryable,
            }
        )
        return 1
    except ApiClientError as error:
        _print_json(
            {
                "status": "FAILED",
                "provider": args.provider,
                "runId": run_id,
                "code": error.code,
                "message": error.message,
            }
        )
        return 1
    except Exception as error:  # noqa: BLE001 - el CLI debe reportar fallos controlados
        if api is None and run_id:
            api = ApiClient()
        if api is not None:
            _safe_fail(api, run_id, "INGESTION_ERROR", str(error), False)
        _print_json(
            {
                "status": "FAILED",
                "provider": args.provider,
                "runId": run_id,
                "code": "INGESTION_ERROR",
                "message": str(error),
            }
        )
        return 1


def _parse_iso(value: object) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return None
    return parsed.astimezone(UTC)


def _validate_fixture_row(row: dict[str, Any]) -> list[str]:
    problems: list[str] = []
    status = row.get("status")
    home_score = row.get("homeScore")
    away_score = row.get("awayScore")
    if _parse_iso(row.get("scheduledAt")) is None:
        problems.append("scheduledAt inválido o sin zona horaria")
    if not isinstance(row.get("homeTeam"), dict) or not isinstance(row.get("awayTeam"), dict):
        problems.append("faltan referencias de equipos")
    else:
        home_id = row["homeTeam"].get("id")
        away_id = row["awayTeam"].get("id")
        if not home_id or not away_id or home_id == away_id:
            problems.append("equipos local/visitante inválidos")
    if status == "FINISHED":
        if home_score is None or away_score is None:
            problems.append("partido FINISHED sin marcador completo")
        elif (
            not isinstance(home_score, int)
            or not isinstance(away_score, int)
            or home_score < 0
            or away_score < 0
            or home_score > 30
            or away_score > 30
        ):
            problems.append("marcador fuera de rango")
    elif status == "SCHEDULED":
        if home_score is not None or away_score is not None:
            problems.append("partido SCHEDULED con marcador")
    else:
        problems.append(f"estado desconocido: {status}")
    return problems


def _command_validate_data(args: argparse.Namespace) -> int:
    try:
        with ApiClient(base_url=args.api_url) as api:
            page = 1
            checked = 0
            errors: list[dict[str, Any]] = []
            status_counts: dict[str, int] = {}
            while True:
                response = api.get("fixtures", params={"page": page, "pageSize": 100})
                items = response.get("items", []) if isinstance(response, dict) else []
                total = int(response.get("total", 0)) if isinstance(response, dict) else 0
                for row in items:
                    checked += 1
                    status = str(row.get("status", "UNKNOWN"))
                    status_counts[status] = status_counts.get(status, 0) + 1
                    problems = _validate_fixture_row(row)
                    if problems:
                        errors.append({"fixtureId": row.get("id"), "problems": problems})
                if not items or page * 100 >= total:
                    break
                page += 1
            result = {
                "ok": len(errors) == 0,
                "checkedFixtures": checked,
                "statusCounts": status_counts,
                "errors": errors[:50],
                "totalErrors": len(errors),
            }
            _print_json(result)
            return 0 if not errors else 1
    except ApiClientError as error:
        _print_json({"ok": False, "code": error.code, "message": error.message})
        return 1


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python -m matchmind.cli", description="CLI de MatchMind")
    sub = parser.add_subparsers(dest="command", required=True)

    providers = sub.add_parser("providers", help="Mostrar proveedores y estado de configuración")
    providers.set_defaults(func=_command_providers)

    check = sub.add_parser("check", help="Validar configuración y conectividad de un proveedor")
    check.add_argument("--provider", default="openfootball")
    check.set_defaults(func=_command_check)

    ingest = sub.add_parser("ingest", help="Ejecutar ingestión OpenFootball")
    ingest.add_argument("--provider", default="openfootball")
    ingest.add_argument("--competition", help="Clave de competición, p. ej. en.1 o en.1,es.1")
    ingest.add_argument(
        "--all-competitions",
        action="store_true",
        help="Importar todas las competiciones disponibles",
    )
    ingest.add_argument("--seasons", help="Temporadas separadas por coma, p. ej. 2024-25,2025-26")
    ingest.add_argument(
        "--all-seasons", action="store_true", help="Importar todas las temporadas del manifiesto"
    )
    ingest.add_argument(
        "--dry-run", action="store_true", help="Analizar y validar sin persistir cambios"
    )
    ingest.add_argument("--run-id", help="ID de ejecución creado por la API")
    ingest.set_defaults(func=_command_ingest)

    validate = sub.add_parser(
        "validate-data", help="Validar los datos ya importados a través de la API"
    )
    validate.add_argument("--api-url", default=None)
    validate.set_defaults(func=_command_validate_data)

    worker = sub.add_parser("worker", help="Procesar trabajos de análisis pendientes")
    worker.add_argument("--once", action="store_true", help="Procesar un único trabajo")
    worker.add_argument("--job-id", help="ID de trabajo concreto a reclamar y procesar")
    worker.set_defaults(func=_command_worker)

    backtest = sub.add_parser("backtest", help="Evaluación temporal walk-forward del baseline")
    backtest.add_argument("--competition", default="en.1", help="Clave de competición")
    backtest.add_argument("--seasons", help="Temporadas separadas por coma")
    backtest.add_argument(
        "--min-train", type=int, default=60, help="Mínimo de partidos para entrenar"
    )
    backtest.add_argument("--window", type=int, default=10, help="Ventana de forma reciente")
    backtest.add_argument("--upload", action="store_true", help="Guardar el informe en la API")
    backtest.set_defaults(func=_command_backtest)

    return parser


def _command_worker(args: argparse.Namespace) -> int:
    from matchmind.worker import run_worker

    return run_worker(once=args.once, job_id=args.job_id)


def _command_backtest(args: argparse.Namespace) -> int:
    from matchmind.evaluation.backtest import run_backtest_cli

    return run_backtest_cli(args)


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    func: Any = args.func
    return int(func(args))


if __name__ == "__main__":
    sys.exit(main())
