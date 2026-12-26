# Ingestion Rules

## Reglas generales

- Cada collector debe ser independiente.
- Usar timeouts y límites de concurrencia.
- Respetar rate limits y términos.
- Implementar reintentos con backoff para errores transitorios.
- No reintentar indefinidamente errores permanentes.
- No saltarse autenticación, CAPTCHA ni protecciones.
- Registrar errores y métricas de ejecución.
- Mantener idempotencia.
- Validar antes de persistir.
- Preservar datos originales solo cuando la licencia lo permita.

## Collector interface

Cada collector debería implementar operaciones equivalentes a:
- `health_check`;
- `fetch_incremental`;
- `fetch_historical` cuando esté permitido;
- `parse`;
- `get_checkpoint`;
- `update_checkpoint`.

Los detalles concretos se definirán en el código Python.

## Normalización

Resolver:
- nombres y alias de equipos;
- nombres y alias de jugadores;
- competiciones y temporadas;
- zonas horarias;
- unidades;
- estados de partidos;
- posiciones de jugadores.

Las coincidencias ambiguas deben quedar pendientes de revisión; no fusionar entidades solo por similitud de nombre.

## Observabilidad

Registrar proveedor, ejecución, duración, registros recibidos, aceptados, rechazados, duplicados y errores. No registrar secretos ni datos personales innecesarios.

## Datos manuales

La captura manual es válida para el MVP si registra:
- valor;
- entidad;
- fuente;
- fecha de captura;
- persona/proceso que lo ingresó;
- nivel de confirmación;
- observaciones.
