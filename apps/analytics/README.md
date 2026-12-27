# MatchMind Analytics

Motor analítico en Python: ingestión, normalización, estadística, machine learning, simulación y evaluación.

La Fase 0 deja configurado el paquete instalable y los contratos internos versionados entre NestJS y Python (`docs/api/internal-contracts.md`).

## Entorno local

```bash
cd apps/analytics
python -m venv .venv
.venv/Scripts/python -m pip install -e ".[dev]"   # Windows
# source .venv/bin/activate && pip install -e ".[dev]"   # macOS/Linux
```

## Comandos

```bash
.venv/Scripts/python -m pytest
.venv/Scripts/python -m ruff check .
.venv/Scripts/python -m ruff format --check .
.venv/Scripts/python -m mypy src
```

## Estructura

```text
src/matchmind/
└── contracts/   # Contratos Pydantic de jobs y resultados (versión 1.0)
tests/
```

Los módulos de ingestión, features, modelos y simulación se añadirán cuando exista la primera fuente de datos aprobada y sus pruebas correspondientes.
