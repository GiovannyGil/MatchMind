# Architecture Decision Records (ADR)

Las decisiones arquitectónicas relevantes se registran aquí para conservar contexto, alternativas y consecuencias.

## Formato

Crear un archivo por decisión: `NNNN-short-title.md`.

Plantilla:

```markdown
# ADR-NNNN: Título

- Estado: Proposed | Accepted | Superseded | Rejected
- Fecha: YYYY-MM-DD

## Contexto
¿Qué problema o necesidad requiere una decisión?

## Decisión
¿Qué se decide?

## Alternativas consideradas
¿Qué otras opciones se evaluaron?

## Consecuencias
¿Qué ventajas, costos y limitaciones introduce?

## Referencias
Documentos o discusiones relacionadas.
```

## Decisiones iniciales a registrar

1. Monorepo con pnpm/Turborepo.
2. NestJS como backend principal y Python como motor analítico.
3. SQLite + Prisma para persistencia inicial.
4. Local-first y presupuesto inicial de cero.
5. Contratos de jobs para NestJS/Python.
6. Next.js para web y Expo para móvil futuro.
7. Tailwind + shadcn/ui personalizado.
8. LLM local opcional, separado del cálculo estadístico.
