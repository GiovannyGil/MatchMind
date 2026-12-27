# ADR-0003: SQLite y Prisma como persistencia inicial

- Estado: Accepted
- Fecha: 2026-12-26

## Contexto

El MVP debe funcionar localmente con costo cero y sin administrar servidores de base de datos. Prisma aporta migraciones versionadas y cliente tipado para NestJS.

## Decisión

Usar SQLite en desarrollo y Prisma ORM/Migrate como persistencia operativa inicial. Prisma 7 se conecta mediante el driver adapter de `better-sqlite3`. Python no abre conexiones de escritura sobre las tablas operativas.

## Alternativas consideradas

- PostgreSQL desde el primer día.
- Acceso SQL directo sin ORM ni migraciones.
- Almacenamiento en archivos JSON.

## Consecuencias

- Ejecución local inmediata y respaldo portable.
- Las decisiones de tipos, IDs y precisión quedan documentadas en `docs/database/`.
- La migración futura a PostgreSQL requerirá revisar tipos y migraciones.

## Referencias

- `docs/database/erd.md`
- `docs/database/data-dictionary.md`
- `docs/database/temporal-data.md`
- `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/`
