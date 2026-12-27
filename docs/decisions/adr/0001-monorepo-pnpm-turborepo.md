# ADR-0001: Monorepo con pnpm y Turborepo

- Estado: Accepted
- Fecha: 2026-12-26

## Contexto

MatchMind incluye aplicaciones web, API y motor analítico, además de paquetes compartidos. Se necesita una estructura única, reproducible y con tareas coordinadas sin introducir infraestructura innecesaria.

## Decisión

Usar un monorepo con pnpm workspaces (`apps/*`, `packages/*`) y Turborepo para orquestar `build`, `dev`, `lint`, `test` y `typecheck`. Cada aplicación mantiene sus propias dependencias y configuración.

## Alternativas consideradas

- Repositorios separados por aplicación.
- npm workspaces o Yarn workspaces.
- Nx como sistema de tareas.

## Consecuencias

- Dependencias eficientes en disco y lockfile único.
- Las tareas respetan el grafo de dependencias entre paquetes.
- El pipeline de Python (`apps/analytics`) se ejecuta fuera de Turborepo con su propio `pyproject.toml`.

## Referencias

- `README.md` sección 5.
- `pnpm-workspace.yaml`, `turbo.json`.
