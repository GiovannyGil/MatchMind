from __future__ import annotations

import re
import unicodedata


def clean_display_name(value: str) -> str:
    """Colapsa espacios y recorta sin alterar mayúsculas ni acentos."""
    return " ".join(value.split())


def slugify_identifier(value: str) -> str:
    """Identificador estable ASCII para nombres de proveedores externos."""
    normalized = unicodedata.normalize("NFKD", clean_display_name(value))
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii").lower()
    ascii_text = ascii_text.replace("&", " and ")
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    return slug or "sin-nombre"
