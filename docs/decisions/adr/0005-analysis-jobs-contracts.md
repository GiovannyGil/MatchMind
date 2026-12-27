# ADR-0005: Contratos de jobs para NestJS y Python

- Estado: Accepted
- Fecha: 2026-12-26

## Contexto

La primera versión no necesita Redis, Kafka ni colas dedicadas, pero NestJS y Python deben intercambiar solicitudes y resultados sin acoplarse ni procesar dos veces el mismo trabajo.

## Decisión

Usar trabajos persistidos en `analysis_jobs` con estados (`PENDING`, `RUNNING`, `RETRY_WAIT`, `SUCCEEDED`, `FAILED`, `CANCELLED`), reclamación atómica, lease con heartbeat y reintentos con backoff. El contrato JSON versionado se define con Pydantic en `apps/analytics` y tipos compartidos en TypeScript.

## Alternativas consideradas

- Cola distribuida desde el MVP.
- Llamada HTTP síncrona desde NestJS a Python.
- Compartir acceso de escritura a la base de datos.

## Consecuencias

- Simple de operar localmente y auditable.
- El contrato incluye fechas UTC ISO 8601, probabilidades en `[0, 1]`, `null` para desconocido y errores con `correlationId`.
- Una cola dedicada solo se añadirá si el volumen lo exige.

## Referencias

- `docs/architecture/system-overview.md`
- `docs/api/internal-contracts.md`
- `apps/analytics/src/matchmind/contracts/`
