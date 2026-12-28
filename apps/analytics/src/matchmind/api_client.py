from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import httpx

DEFAULT_API_URL = "http://127.0.0.1:3001"


def _dotenv_value(key: str) -> str | None:
    """Lee una variable del .env local sin dependencias externas (solo si falta en el entorno)."""
    current = Path.cwd().resolve()
    for directory in [current, *current.parents][:4]:
        candidate = directory / ".env"
        if not candidate.is_file():
            continue
        try:
            lines = candidate.read_text(encoding="utf-8").splitlines()
        except OSError:
            continue
        for line in lines:
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            name, _, value = stripped.partition("=")
            if name.strip() != key:
                continue
            cleaned = value.strip().strip('"').strip("'")
            return cleaned or None
    return None


class ApiClientError(Exception):
    def __init__(
        self,
        message: str,
        *,
        code: str = "API_ERROR",
        status: int | None = None,
        details: list[Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.details = details or []


class ApiClient:
    """Cliente HTTP para los endpoints públicos e internos de NestJS."""

    def __init__(
        self,
        *,
        base_url: str | None = None,
        internal_token: str | None = None,
        timeout_seconds: float = 180.0,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        resolved_url = base_url or os.environ.get("MATCHMIND_API_URL") or _dotenv_value("API_URL")
        if resolved_url and "://" not in resolved_url:
            port = resolved_url if resolved_url.isdigit() else "3001"
            resolved_url = f"http://127.0.0.1:{port}"
        self.base_url = (resolved_url or DEFAULT_API_URL).rstrip("/")
        self.internal_token = (
            internal_token
            or os.environ.get("INTERNAL_API_TOKEN")
            or _dotenv_value("INTERNAL_API_TOKEN")
            or ""
        )
        self._client = httpx.Client(timeout=timeout_seconds, transport=transport)
        self._prefix = f"{self.base_url}/api/v1"

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> ApiClient:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    def _headers(self, internal: bool) -> dict[str, str]:
        headers = {"Accept": "application/json"}
        if internal:
            headers["x-internal-token"] = self.internal_token
        return headers

    def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        json_body: Any | None = None,
        internal: bool = False,
    ) -> Any:
        url = f"{self._prefix}/{path.lstrip('/')}"
        try:
            response = self._client.request(
                method,
                url,
                params=params,
                json=json_body,
                headers=self._headers(internal),
            )
        except httpx.TimeoutException as error:
            raise ApiClientError(
                f"Tiempo de espera agotado al llamar a la API ({url}).",
                code="API_TIMEOUT",
            ) from error
        except httpx.RequestError as error:
            raise ApiClientError(
                f"No se pudo conectar con la API en {self.base_url}. "
                "Inicia NestJS antes de ejecutar el comando.",
                code="API_UNAVAILABLE",
            ) from error

        if response.status_code >= 400:
            code = f"HTTP_{response.status_code}"
            message = f"La API respondió HTTP {response.status_code}."
            details: list[Any] = []
            try:
                body = response.json()
                error_body = body.get("error") if isinstance(body, dict) else None
                if isinstance(error_body, dict):
                    code = str(error_body.get("code", code))
                    message = str(error_body.get("message", message))
                    raw_details = error_body.get("details")
                    if isinstance(raw_details, list):
                        details = raw_details
            except ValueError:
                pass
            raise ApiClientError(message, code=code, status=response.status_code, details=details)

        if response.status_code == 204 or not response.content:
            return None
        try:
            return response.json()
        except ValueError as error:
            raise ApiClientError(
                "La API devolvió una respuesta que no es JSON.", code="BAD_RESPONSE"
            ) from error

    def get(
        self, path: str, *, params: dict[str, Any] | None = None, internal: bool = False
    ) -> Any:
        return self._request("GET", path, params=params, internal=internal)

    def post(self, path: str, *, json_body: Any | None = None, internal: bool = False) -> Any:
        return self._request("POST", path, json_body=json_body, internal=internal)
