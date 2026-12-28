from __future__ import annotations

import contextlib
import json
import time
from typing import Any

from matchmind.api_client import ApiClient, ApiClientError
from matchmind.contracts.results import AnalysisResult
from matchmind.statistics.model import build_analysis_result
from matchmind.statistics.validation import validate_analysis_result

POLL_INTERVAL_SECONDS = 5.0


def _print_json(data: Any) -> None:
    print(json.dumps(data, ensure_ascii=False, indent=2, default=str))


class WorkerProcessingError(Exception):
    def __init__(self, code: str, message: str, *, retryable: bool) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.retryable = retryable


def process_claimed_job(api: ApiClient, claim: dict[str, Any]) -> dict[str, Any]:
    job = claim.get("job")
    if not isinstance(job, dict):
        raise WorkerProcessingError(
            "INVALID_CLAIM", "La reclamación no incluye job.", retryable=False
        )
    job_id = job.get("id")
    if not isinstance(job_id, str) or not job_id:
        raise WorkerProcessingError(
            "INVALID_CLAIM", "El trabajo reclamado no tiene id.", retryable=False
        )

    fixture = claim.get("fixture")
    history = claim.get("history")
    sources = claim.get("sources")
    if not isinstance(fixture, dict):
        raise WorkerProcessingError(
            "INVALID_DATASET", "La reclamación no incluye fixture.", retryable=False
        )
    if not isinstance(history, list):
        raise WorkerProcessingError(
            "INVALID_DATASET", "La reclamación no incluye history.", retryable=False
        )
    if not isinstance(sources, list):
        sources = []

    result = build_analysis_result(
        job=job,
        fixture=fixture,
        history=history,
        sources=sources,
    )
    errors = validate_analysis_result(result)
    if errors:
        raise WorkerProcessingError(
            "RESULT_VALIDATION_FAILED",
            "El resultado no superó la validación independiente: " + "; ".join(errors[:5]),
            retryable=False,
        )

    serialized = result.model_dump(mode="json", by_alias=True)
    # Segunda barrera: el contrato Pydantic debe poder releer lo que se envía por la API.
    revalidated = AnalysisResult.model_validate(serialized)
    payload = revalidated.model_dump(mode="json", by_alias=True)

    api.post(
        f"internal/analysis-jobs/{job_id}/complete",
        json_body={"result": payload},
        internal=True,
    )
    return {
        "jobId": job_id,
        "status": "SUCCEEDED",
        "modelVersion": result.model_version,
        "dataQuality": result.data_quality.level.value,
        "homeWin": round(result.probabilities.home_win, 6),
        "draw": round(result.probabilities.draw, 6),
        "awayWin": round(result.probabilities.away_win, 6),
    }


def run_worker(*, once: bool = False, job_id: str | None = None) -> int:
    single = once or job_id is not None
    processed = 0
    try:
        with ApiClient() as api:
            while True:
                try:
                    claim = api.post(
                        "internal/analysis-jobs/claim",
                        json_body={"jobId": job_id} if job_id else {},
                        internal=True,
                    )
                except ApiClientError as error:
                    _print_json(
                        {
                            "status": "FAILED",
                            "stage": "claim",
                            "code": error.code,
                            "message": error.message,
                        }
                    )
                    return 1

                if not isinstance(claim, dict) or not claim.get("job"):
                    _print_json({"status": "NO_JOB", "processed": processed})
                    return 0
                job = claim["job"]
                target_id = job.get("id") if isinstance(job, dict) else None

                try:
                    summary = process_claimed_job(api, claim)
                    processed += 1
                    _print_json(summary)
                except WorkerProcessingError as error:
                    _print_json(
                        {
                            "status": "FAILED",
                            "jobId": target_id,
                            "code": error.code,
                            "message": error.message,
                            "retryable": error.retryable,
                        }
                    )
                    if isinstance(target_id, str) and target_id:
                        _safe_fail(api, target_id, error.code, error.message, error.retryable)
                    if single:
                        return 1
                except ApiClientError as error:
                    # Fallo de comunicación: puede ser reintentable si la API no respondió a tiempo.
                    retryable = error.code in {"API_TIMEOUT", "API_UNAVAILABLE"}
                    if isinstance(target_id, str) and target_id:
                        _safe_fail(api, target_id, error.code, error.message, retryable)
                    _print_json(
                        {
                            "status": "FAILED",
                            "jobId": target_id,
                            "code": error.code,
                            "message": error.message,
                            "retryable": retryable,
                        }
                    )
                    if single:
                        return 1
                except Exception as error:  # noqa: BLE001 - el worker debe reportar fallos controlados
                    if isinstance(target_id, str) and target_id:
                        _safe_fail(api, target_id, "ANALYSIS_ERROR", str(error), False)
                    _print_json(
                        {
                            "status": "FAILED",
                            "jobId": target_id,
                            "code": "ANALYSIS_ERROR",
                            "message": str(error),
                            "retryable": False,
                        }
                    )
                    if single:
                        return 1

                if single:
                    return 0
                time.sleep(POLL_INTERVAL_SECONDS)
    except ApiClientError as error:
        _print_json(
            {"status": "FAILED", "stage": "worker", "code": error.code, "message": error.message}
        )
        return 1


def _safe_fail(api: ApiClient, job_id: str, code: str, message: str, retryable: bool) -> None:
    with contextlib.suppress(ApiClientError):
        api.post(
            f"internal/analysis-jobs/{job_id}/fail",
            json_body={"code": code, "message": message[:2000], "retryable": retryable},
            internal=True,
        )
