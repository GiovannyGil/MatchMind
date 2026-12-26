# System Overview

## Propósito

Definir los límites, responsabilidades y comunicación entre las aplicaciones de MatchMind. Este documento describe la arquitectura objetivo; la implementación se realizará por fases y no exige desplegar todos los componentes desde el primer día.

## Contexto y límites

### Aplicaciones

- **Web (`apps/web`):** interfaz de usuario Next.js.
- **Mobile (`apps/mobile`):** aplicación React Native + Expo futura.
- **API (`apps/api`):** backend NestJS, API pública de la aplicación y orquestación.
- **Analytics (`apps/analytics`):** workers Python, ingestión, estadística, ML y simulación.
- **AI runtime:** Ollama local opcional, consumido por el módulo AI de Python.

### Propiedad de responsabilidades

| Responsabilidad | Propietario |
|---|---|
| Autenticación/autorización futura | NestJS |
| Reglas de negocio y API | NestJS |
| Escrituras operativas de base de datos | NestJS |
| Adquisición y transformación científica | Python |
| Features y modelos | Python |
| Inferencia estadística | Python |
| Explicaciones generativas | LLM local, mediado por Python |
| Presentación y navegación | Web/Mobile |

NestJS será el propietario lógico de las escrituras operativas. Python no debe escribir directamente en tablas operativas compartidas. Los resultados de análisis se devolverán mediante contratos internos y NestJS los persistirá. Si más adelante se decide que Python sea dueño de un almacén analítico separado, esa decisión deberá documentarse mediante ADR.

## Vista de contenedores

```text
Browser ──HTTP──> Next.js ──HTTP/JSON──> NestJS API
Mobile  ──HTTP─────────────────────────> NestJS API
                                         │
                                         ├── SQLite (operational data)
                                         ├── analysis_jobs
                                         └── internal contracts
                                                   │
                                             Python worker
                                                   │
                                  raw files / datasets / model files
                                                   │
                                            Ollama (optional)
```

## Comunicación inicial

1. Cliente envía una solicitud a NestJS.
2. NestJS autentica/valida cuando corresponda y verifica parámetros.
3. NestJS crea un `analysis_job` con estado `PENDING`.
4. Worker Python reclama un trabajo mediante un mecanismo de polling con lease/timeout.
5. Python ejecuta el trabajo y produce un resultado estructurado.
6. Python entrega el resultado a NestJS mediante un contrato versionado.
7. NestJS valida y persiste el resultado, actualiza el estado del trabajo.
8. El cliente consulta estado y resultado.

El polling es una solución inicial, no una arquitectura definitiva de alta escala. Se debe evitar que dos workers procesen el mismo trabajo simultáneamente mediante reclamación atómica, lease y política de reintentos.

## Estados de trabajo

`PENDING -> RUNNING -> SUCCEEDED`

Estados alternativos:
- `FAILED`: fallo no recuperable o reintentos agotados.
- `CANCELLED`: cancelado explícitamente.
- `RETRY_WAIT`: espera antes de reintentar.

Los trabajos deben tener `attempt_count`, `created_at`, `started_at`, `finished_at`, `heartbeat_at`, `error_code` y un identificador de correlación.

## Contratos

- JSON con esquemas versionados.
- Identificadores internos estables.
- Fechas ISO 8601 en UTC.
- Unidades explícitas.
- Probabilidades en rango `[0, 1]`.
- Valores desconocidos representados como `null` o estado explícito, nunca inventados.
- Errores con código estable y mensaje seguro.

Ver `../api/internal-contracts.md`.

## Persistencia y archivos

SQLite se usa inicialmente para entidades operativas y resultados consultables. Archivos raw, datasets y artefactos de modelos viven bajo `data/`, fuera de Git. La aplicación debe guardar referencias, hashes, tamaños, proveedor y metadatos; no depender de rutas absolutas del equipo.

## Escalabilidad

Evolución posible, no requisito inicial:
- SQLite -> PostgreSQL.
- Polling de trabajos -> cola dedicada.
- Workers locales -> workers distribuidos.
- Archivos locales -> object storage.
- Ollama local -> servicio de inferencia dedicado, si se justifica.

No se introducen microservicios adicionales, Redis, Kafka o Kubernetes en el MVP.

## Decisiones relacionadas

- NestJS + Python: ver ADR correspondiente cuando se cree.
- SQLite + Prisma: ver documentos de base de datos.
- Local-first: decisión de producto y restricción de costos.
