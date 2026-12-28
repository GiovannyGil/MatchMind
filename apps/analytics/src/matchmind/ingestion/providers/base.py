from abc import ABC, abstractmethod
from typing import Any

from matchmind.ingestion.contracts import IngestionPayload, ProviderDescriptor


class ProviderError(Exception):
    """Error controlado de un proveedor de datos."""

    def __init__(self, code: str, message: str, *, retryable: bool = False) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.retryable = retryable


class IngestionProvider(ABC):
    descriptor: ProviderDescriptor

    @abstractmethod
    def health_check(self) -> dict[str, Any]:
        """Comprueba configuración y conectividad sin descargar datasets completos."""

    @abstractmethod
    def build_payload(
        self,
        *,
        competitions: list[str] | None = None,
        seasons: list[str] | None = None,
        include_raw: bool = True,
    ) -> IngestionPayload:
        """Descarga, parsea, normaliza y valida datos; no persiste en la base."""
