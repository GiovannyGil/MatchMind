# ADR-0002: NestJS como backend principal y Python como motor analítico

- Estado: Accepted
- Fecha: 2026-12-26

## Contexto

La plataforma necesita reglas de negocio, API REST y persistencia operativa, además de estadística, machine learning y simulación. Mezclar ambas responsabilidades incrementa el acoplamiento y dificulta las pruebas.

## Decisión

NestJS es el punto de entrada, dueño de la lógica de negocio y de las escrituras operativas. Python ejecuta ingestión, features, modelos, simulaciones y evaluación como motor independiente. La integración inicial será por trabajos persistidos y contratos JSON versionados.

## Alternativas consideradas

- Backend único en Python (FastAPI).
- Backend único en TypeScript con cálculos estadísticos.
- Comunicación directa por HTTP síncrono desde el inicio.

## Consecuencias

- Separación clara entre dominio operativo y cómputo científico.
- Python no escribe en las mismas tablas operativas que NestJS.
- Los contratos deben versionarse y validarse en ambos lados.

## Referencias

- `docs/architecture/system-overview.md`
- `docs/architecture/backend-architecture.md`
- `docs/api/internal-contracts.md`
