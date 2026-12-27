# ADR-0007: Tailwind y shadcn/ui personalizado

- Estado: Accepted
- Fecha: 2026-12-26

## Contexto

La interfaz necesita una identidad propia de dashboard deportivo oscuro, sin parecer una plantilla genérica ni una casa de apuestas. Los tokens visuales ya están definidos.

## Decisión

Usar Tailwind CSS v4 con los tokens centralizados en `apps/web/app/globals.css`. Adoptar shadcn/ui como base de componentes cuando se implementen los primitivos de la Fase 3, siempre adaptados a los tokens de MatchMind.

## Alternativas consideradas

- Librería de componentes cerrada con tema por defecto.
- CSS-in-JS sin tokens compartidos.
- Estilos puntuales por componente sin sistema de diseño.

## Consecuencias

- Los colores y tipografía viven en un único tema.
- La interfaz no contiene reglas de negocio ni cálculos estadísticos críticos.
- Cada estado de pantalla debe cubrir loading, empty, partial, stale, error y success.

## Referencias

- `docs/design/design-system.md`
- `docs/design/ui-guidelines.md`
- `apps/web/app/globals.css`
