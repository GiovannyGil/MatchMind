# Design System

## Dirección

**Dark Premium — Sports Intelligence Dashboard.**

La interfaz debe comunicar precisión, tecnología y profundidad analítica. No debe imitar una casa de apuestas ni una plantilla SaaS genérica.

## Design tokens

| Token | Hex |
|---|---|
| `background` | `#0B1015` |
| `surface` | `#111923` |
| `surface-elevated` | `#182330` |
| `border` | `#263442` |
| `primary` | `#05D12E` |
| `primary-hover` | `#42D105` |
| `secondary-accent` | `#05D194` |
| `text-primary` | `#F1F5F9` |
| `text-secondary` | `#94A3B8` |
| `success` | `#22C55E` |
| `warning` | `#F59E0B` |
| `danger` | `#EF4444` |
| `info` | `#3B82F6` |

Los tokens deben centralizarse en el tema de Tailwind/CSS. Evitar valores hex dispersos por los componentes.

## Tipografía

Elegir una familia sans-serif moderna, legible y disponible localmente. La decisión final se tomará al implementar el sistema visual. Usar una escala tipográfica consistente, números tabulares para estadísticas y pesos moderados.

## Componentes

- Button, Input, Select, Dialog, Drawer, Tabs, Tooltip.
- Card, DataTable, Badge, StatCard.
- TeamCard, PlayerCard, MatchCard.
- ProbabilityBar, MetricDelta, AvailabilityStatus.
- Chart wrappers con leyendas y unidades claras.
- Skeleton, EmptyState, ErrorState.

shadcn/ui es una base de componentes, no una identidad visual final. Cada componente debe adaptarse a los tokens de MatchMind.

## Principios de visualización

- Mostrar unidades y periodo de cada métrica.
- No usar color como única forma de comunicar estado.
- Evitar gráficos 3D.
- No truncar información crítica sin mecanismo para verla.
- Indicar fuente y fecha de actualización.
- Distinguir datos confirmados de estimaciones.
- Mostrar tamaño de muestra cuando sea relevante.
- Evitar dashboards saturados.

## Accesibilidad y responsive

- Contraste suficiente.
- Navegación por teclado.
- Estados focus visibles.
- Etiquetas accesibles.
- Diseño adaptable a móvil/tablet/escritorio.
- Tablas densas con alternativa responsive.
- Animaciones sutiles y respetuosas con `prefers-reduced-motion`.
