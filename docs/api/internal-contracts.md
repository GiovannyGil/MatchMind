# Internal Contracts: NestJS ↔ Python

## Objetivo

Definir una frontera explícita y versionada entre el backend de negocio y el motor analítico.

## Principios

- JSON validable.
- Contratos versionados.
- IDs internos, no nombres como identificadores primarios.
- Fechas UTC ISO 8601.
- Unidades explícitas.
- Probabilidades en `[0, 1]`.
- `null` para desconocido; no fabricar valores.
- Resultados idempotentes.
- Errores con códigos estables.

## Analysis job (conceptual)

```json
{
  "contractVersion": "1.0",
  "jobId": "job_...",
  "jobType": "MATCH_ANALYSIS",
  "requestedAt": "2026-01-01T12:00:00Z",
  "predictionCutoff": "2026-01-01T12:00:00Z",
  "fixtureId": "fixture_...",
  "options": {
    "includeLineupScenarios": true,
    "markets": ["1X2", "TOTAL_GOALS"]
  }
}
```

## Resultado (conceptual)

```json
{
  "contractVersion": "1.0",
  "jobId": "job_...",
  "status": "SUCCEEDED",
  "modelVersion": "poisson-baseline-1",
  "generatedAt": "2026-01-01T12:00:05Z",
  "dataQuality": {
    "level": "MEDIUM",
    "missingFields": [],
    "warnings": []
  },
  "probabilities": {
    "homeWin": 0.38,
    "draw": 0.29,
    "awayWin": 0.33
  },
  "metadata": {
    "featureSetVersion": "1"
  }
}
```

Los ejemplos son ilustrativos; los esquemas formales se implementarán con Pydantic en Python y validación equivalente en NestJS.

## Job lifecycle

`PENDING`, `RUNNING`, `RETRY_WAIT`, `SUCCEEDED`, `FAILED`, `CANCELLED`.

El worker debe reclamar trabajos atómicamente, renovar heartbeat y evitar procesar dos veces el mismo trabajo. Los reintentos deben tener límite y backoff.

## Errores

Cada error incluye:
- `code`;
- `message` seguro;
- `retryable`;
- `details` no sensibles;
- `correlationId`.

No incluir stack traces ni datos secretos en contratos.
