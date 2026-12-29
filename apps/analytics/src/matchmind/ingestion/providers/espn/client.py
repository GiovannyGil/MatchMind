from __future__ import annotations

import hashlib
import os
import time
from collections.abc import Callable
from datetime import UTC, datetime

import httpx

from matchmind.ingestion.providers.base import ProviderError
from matchmind.ingestion.providers.openfootball.client import FetchedResource

DEFAULT_BASE_URL = "https://site.api.espn.com/apis/site/v2/sports/soccer"
DEFAULT_USER_AGENT = "MatchMind/0.1 (local development)"
RETRYABLE_STATUS = {429, 500, 502, 503, 504}


class EspnClient:
    """Cliente HTTP para los marcadores públicos JSON de ESPN."""

    def __init__(
        self,
        *,
        base_url: str | None = None,
        user_agent: str | None = None,
        timeout_seconds: float = 30.0,
        max_attempts: int = 3,
        sleep: Callable[[float], None] = time.sleep,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        resolved = (
            base_url
            or os.environ.get("ESPN_BASE_URL")
            or DEFAULT_BASE_URL
        ).rstrip("/")
        self.base_url = resolved
        self.user_agent = user_agent or os.environ.get("INGESTION_USER_AGENT") or DEFAULT_USER_AGENT
        self.max_attempts = max(1, max_attempts)
        self._sleep = sleep
        self._client = httpx.Client(
            timeout=timeout_seconds,
            follow_redirects=True,
            transport=transport,
            headers={
                "User-Agent": self.user_agent,
                "Accept": "application/json, */*;q=0.5",
            },
        )

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> EspnClient:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    def url_for(self, slug: str, year: int, *, limit: int = 1000) -> str:
        return f"{self.base_url}/{slug}/scoreboard?dates={year}&limit={limit}"

    def fetch_year(self, slug: str, year: int) -> FetchedResource:
        url = self.url_for(slug, year)
        content = self._with_retries(lambda: self._get_once(url), url)
        return FetchedResource(
            url=url,
            content=content,
            content_hash=hashlib.sha256(content).hexdigest(),
            retrieved_at=datetime.now(UTC),
        )

    def check(self, slug: str, year: int) -> dict[str, object]:
        url = self.url_for(slug, year, limit=1)
        content = self._with_retries(lambda: self._get_once(url), url)
        return {
            "ok": True,
            "url": url,
            "status": 200,
            "contentLength": str(len(content)),
        }

    def _with_retries(self, operation: Callable[[], bytes], url: str) -> bytes:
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
                f"No se pudo conectar con ESPN ({type(error).__name__}).",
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
                f"ESPN respondió HTTP {status} para {url}.",
                retryable=True,
            )
        if status == 404:
            raise ProviderError(
                "PROVIDER_RESOURCE_NOT_FOUND",
                f"ESPN no tiene el recurso solicitado ({url}).",
                retryable=False,
            )
        raise ProviderError(
            "PROVIDER_HTTP_ERROR",
            f"ESPN respondió HTTP {status} para {url}.",
            retryable=False,
        )
