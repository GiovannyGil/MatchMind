from matchmind.ingestion.providers.base import IngestionProvider, ProviderError
from matchmind.ingestion.providers.brazilianfootball.provider import BrazilianFootballProvider
from matchmind.ingestion.providers.espn.provider import EspnPublicProvider
from matchmind.ingestion.providers.openfootball.provider import OpenFootballProvider

_REGISTRY: dict[str, IngestionProvider] = {}


def list_providers() -> list[IngestionProvider]:
    if not _REGISTRY:
        _REGISTRY["openfootball"] = OpenFootballProvider()
        _REGISTRY["espn_public"] = EspnPublicProvider()
        _REGISTRY["brazilianfootball_data"] = BrazilianFootballProvider()
    return list(_REGISTRY.values())


def get_provider(key: str) -> IngestionProvider:
    providers = {provider.descriptor.key: provider for provider in list_providers()}
    if key not in providers:
        raise ProviderError("PROVIDER_NOT_FOUND", f"Proveedor no implementado: {key}")
    return providers[key]


__all__ = [
    "BrazilianFootballProvider",
    "EspnPublicProvider",
    "IngestionProvider",
    "OpenFootballProvider",
    "ProviderError",
    "get_provider",
    "list_providers",
]
