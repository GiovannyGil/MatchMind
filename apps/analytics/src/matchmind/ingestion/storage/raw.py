from __future__ import annotations

import os
from pathlib import Path

from matchmind.ingestion.providers.openfootball.client import FetchedResource


def repo_root() -> Path:
    """Encuentra la raíz del monorepo (pnpm-workspace.yaml)."""
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "pnpm-workspace.yaml").exists():
            return parent
    return Path.cwd()


def data_dir() -> Path:
    configured = os.environ.get("MATCHMIND_DATA_DIR")
    if configured:
        return Path(configured).resolve()
    return repo_root() / "data"


def save_raw_snapshot(
    provider_key: str,
    season: str,
    competition: str,
    resource: FetchedResource,
    *,
    extension: str = "json",
) -> str | None:
    """Guarda el archivo original bajo data/raw cuando la licencia lo permite.

    Devuelve una referencia relativa a la raíz del proyecto (sin rutas absolutas)
    para conservarla en RawDataRecord.storageRef.
    """
    safe_extension = extension.lstrip(".") or "json"
    relative = Path("data") / "raw" / provider_key / season / f"{competition}.{safe_extension}"
    target = data_dir() / "raw" / provider_key / season / f"{competition}.{safe_extension}"
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(resource.content)
    except OSError:
        return None
    return relative.as_posix()
