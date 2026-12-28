from __future__ import annotations

import hashlib
import os
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import TypeVar

import httpx

from matchmind.ingestion.providers.base import ProviderError

DEFAULT_BASE_URL = "https://raw.githubusercontent.com/openfootball/football.json/master"
DEFAULT_USER_AGENT = "MatchMind/0.1 (local development)"
RETRYABLE_STATUS = {429, 500, 502, 503, 504}

T = TypeVar("T")


@dataclass(frozen=True)
class FetchedResource:
    url: str
    content: bytes
    content_hash: str
    retrieved_at: datetime

    @property
    def text(self) -> str:
        return self.content.decode("utf-8")


class OpenFootballClient:
    """Cliente HTTP respetuoso para archivos públicos de OpenFootball."""

    def __init__(
        self,
        *,
        base_url: str | None = None,
        user_agent: str | None = None,
        timeout_seconds: float = 20.0,
        max_attempts: int = 3,
        sleep: Callable[[float], None] = time.sleep,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.base_url = (
            base_url or os.environ.get("OPENFOOTBALL_BASE_URL") or DEFAULT_BASE_URL
        ).rstrip("/")
        self.user_agent = user_agent or os.environ.get("INGESTION_USER_AGENT") or DEFAULT_USER_AGENT
        self.max_attempts = max(1, max_attempts)
        self._sleep = sleep
        self._client = httpx.Client(
            timeout=timeout_seconds,
            follow_redirects=True,
            transport=transport,
            headers={
                "User-Agent": self.user_agent,
                "Accept": "application/json, text/plain;q=0.9, */*;q=0.5",
            },
        )

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> OpenFootballClient:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    def url_for(self, season: str, competition: str) -> str:
        return f"{self.base_url}/{season}/{competition}.json"

    def head(self, season: str, competition: str) -> dict[str, object]:
        url = self.url_for(season, competition)
        return self._with_retries(lambda: self._head_once(url), url)

    def fetch(self, season: str, competition: str) -> FetchedResource:
        url = self.url_for(season, competition)
        content = self._with_retries(lambda: self._get_once(url), url)
        return FetchedResource(
            url=url,
            content=content,
            content_hash=hashlib.sha256(content).hexdigest(),
            retrieved_at=datetime.now(UTC),
        )

    def _with_retries(self, operation: Callable[[], T], url: str) -> T:
        last_error: ProviderError | None = None
        for attempt in range(1, self.max_attempts + 1):
            try:
                return operation()
            except ProviderError as error:
                last_error = error
                if not error.retryable or attempt >= self.max_attempts:
                    break
                self._sleep(min(0.5 * (2 ** (attempt - 1)), 4.0))
        assert last_error is not None
        raise last_error

    def _head_once(self, url: str) -> dict[str, object]:
        try:
            response = self._client.head(url)
        except httpx.RequestError as error:
            raise ProviderError(
                "PROVIDER_UNAVAILABLE",
                f"No se pudo conectar con OpenFootball ({type(error).__name__}).",
                retryable=True,
            ) from error
        self._raise_for_status(response.status_code, url)
        return {
            "ok": True,
            "url": url,
            "status": response.status_code,
            "contentLength": response.headers.get("content-length"),
        }

    def _get_once(self, url: str) -> bytes:
        try:
            response = self._client.get(url)
        except httpx.TimeoutException as error:
            raise ProviderError(
                "PROVIDER_TIMEOUT",
                f"Tiempo de espera agotado al consultar {url}.",
                retryable=True,
            ) from error
        except httpx.RequestError as error:
            raise ProviderError(
                "PROVIDER_UNAVAILABLE",
                f"No se pudo conectar con OpenFootball ({type(error).__name__}).",
                retryable=True,
            ) from error
        self._raise_for_status(response.status_code, url)
        return response.content

    def _raise_for_status(self, status: int, url: str) -> None:
        if 200 <= status < 300:
            return
        if status in RETRYABLE_STATUS:
            raise ProviderError(
                "PROVIDER_HTTP_ERROR",
                f"OpenFootball respondió HTTP {status} para {url}.",
                retryable=True,
            )
        if status == 404:
            raise ProviderError(
                "PROVIDER_RESOURCE_NOT_FOUND",
                f"OpenFootball no tiene el recurso solicitado ({url}).",
                retryable=False,
            )
        raise ProviderError(
            "PROVIDER_HTTP_ERROR",
            f"OpenFootball respondió HTTP {status} para {url}.",
            retryable=False,
        )
