# MatchMind

> **Mira más allá de la puntuación.**  
> Football Intelligence & Prediction Platform.

MatchMind es una plataforma de inteligencia deportiva enfocada inicialmente en fútbol. Recopila, normaliza y analiza información de competiciones, equipos, jugadores, partidos, alineaciones, disponibilidad, estadísticas y mercados deportivos para producir análisis reproducibles y estimaciones probabilísticas.

MatchMind **no es una casa de apuestas**: no recibe dinero, no ejecuta apuestas y no garantiza resultados. Su propósito es investigar el fútbol mediante datos, modelos estadísticos, simulaciones y explicaciones fundamentadas.

## 1. Principios del producto

- **Data-driven:** las conclusiones deben estar sustentadas por datos identificables.
- **Explainable:** cada resultado debe poder explicarse y rastrearse.
- **Reproducible:** una predicción debe poder reconstruirse con sus datos y versión de modelo.
- **Local-first:** el MVP debe ejecutarse en el computador del desarrollador.
- **Zero-cost initial infrastructure:** no depender de servicios pagos para desarrollar o utilizar el MVP.
- **Modular:** cada aplicación y dominio tiene responsabilidades delimitadas.
- **Temporal correctness:** nunca utilizar información que no estuviera disponible al momento de predecir.
- **Honest uncertainty:** distinguir hechos confirmados, estimaciones, rumores y datos desconocidos.

## 2. Alcance inicial

| Dimensión | Decisión |
|---|---|
| Deporte | Fútbol |
| Cobertura | Múltiples ligas y temporadas, según disponibilidad de datos |
| Web | Next.js + React + TypeScript |
| Backend principal | NestJS + TypeScript |
| Motor analítico | Python |
| Móvil futuro | React Native + Expo |
| Base de datos inicial | SQLite |
| ORM de NestJS | Prisma |
| IA generativa local | Ollama, opcional |
| Diseño | Dark premium |
| Infraestructura | Local-first |
| Presupuesto inicial | $0 COP en infraestructura y suscripciones obligatorias |

La cobertura de todas las competiciones es un objetivo arquitectónico, no una promesa de disponibilidad. Cada competición y mercado solo se habilitará cuando exista información suficiente y confiable.

## 3. Arquitectura resumida

```text
Web (Next.js) ─────┐
                   ├── NestJS API ─── SQLite
Mobile (Expo) ─────┘        │
                            ├── Data ingestion / orchestration
                            ├── Domain services
                            └── Analysis jobs
                                     │
                               Python workers
                                     │
                   ┌─────────────────┼─────────────────┐
                   │                 │                 │
              Statistics            ML            Simulation
                   │                 │                 │
                   └─────────────────┼─────────────────┘
                                     │
                               Ollama (optional)
```

NestJS será el punto de entrada y propietario de la lógica de negocio y de las escrituras operativas. Python será el motor científico y de procesamiento. En la primera versión, la comunicación se realizará mediante trabajos persistidos y contratos internos versionados. FastAPI podrá añadirse si más adelante se necesita un servicio HTTP de inferencia.

## 4. Monorepo

```text
matchmind/
├── apps/
│   ├── web/                 # Next.js
│   ├── mobile/              # Expo / React Native (reservado)
│   ├── api/                 # NestJS
│   └── analytics/           # Python workers y motor analítico
├── packages/
│   ├── shared-types/
│   ├── api-client/
│   ├── validation/
│   ├── ui/
│   └── config/
├── data/                    # Datos locales; ignorados por Git
├── infrastructure/
├── docs/
└── scripts/
```

La estructura se materializará gradualmente. No se crearán servicios vacíos ni se añadirán dependencias sin una necesidad concreta.

## 5. Dominios funcionales

1. **Football Explorer:** competiciones, temporadas, equipos, jugadores, calendario y resultados.
2. **Team Intelligence:** forma, fuerza, rendimiento local/visitante y tendencias.
3. **Player Intelligence:** perfiles, minutos, estadísticas y evolución individual.
4. **Availability Intelligence:** lesiones, suspensiones, expulsiones, convocatorias y ausencias.
5. **Lineup Intelligence:** alineaciones confirmadas/probables y escenarios hipotéticos.
6. **Match Center:** contexto integral de cada encuentro.
7. **Prediction Engine:** modelos estadísticos, probabilidades y simulaciones.
8. **Odds Intelligence:** snapshots de cuotas, mercados y comparación probabilística, si hay fuentes compatibles.
9. **AI Analyst:** explicación de resultados con un LLM local; nunca será la fuente de las probabilidades.
10. **Data Center:** proveedores, ingestión, calidad, procedencia y cobertura.
11. **Model Lab:** versiones, backtesting, calibración y evaluación.

## 6. Stack tecnológico

| Área | Tecnología inicial |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Web | Next.js, React, TypeScript |
| UI | Tailwind CSS, shadcn/ui personalizado |
| Estado remoto | TanStack Query |
| Estado local | Zustand |
| Formularios | React Hook Form + Zod |
| Gráficos | Recharts |
| API | NestJS, REST, Swagger/OpenAPI |
| Persistencia | SQLite + Prisma |
| Analytics | Python, Pandas, NumPy, SciPy |
| ML | Scikit-learn, Statsmodels, XGBoost |
| Ingestión | HTTPX, BeautifulSoup; Playwright solo cuando sea necesario y permitido |
| LLM local | Ollama, opcional |
| Testing TS | Jest/Vitest y Playwright |
| Testing Python | Pytest |
| Calidad | ESLint, Prettier, Ruff, MyPy |

Rust no forma parte del MVP. Solo se evaluará si un perfilado demuestra un cuello de botella que justifique su incorporación.

## 7. Diseño visual

**Dirección:** Dark Premium — Sports Intelligence Dashboard.

| Token | Hex | Uso |
|---|---|---|
| Background | `#0B1015` | Fondo principal |
| Surface | `#111923` | Superficies |
| Surface elevated | `#182330` | Tarjetas elevadas |
| Border | `#263442` | Bordes |
| Primary | `#05D12E` | Acción principal |
| Primary hover | `#42D105` | Hover/énfasis |
| Secondary accent | `#05D194` | Acento secundario |
| Text primary | `#F1F5F9` | Texto principal |
| Text secondary | `#94A3B8` | Texto secundario |
| Success | `#22C55E` | Estado positivo |
| Warning | `#F59E0B` | Advertencia |
| Danger | `#EF4444` | Error/estado negativo |
| Info | `#3B82F6` | Información |

La interfaz debe priorizar jerarquía visual, legibilidad, gráficos comprensibles, densidad controlada, accesibilidad, estados vacíos y carga, y responsive design. No debe parecer una casa de apuestas ni una plantilla administrativa genérica.

## 8. Datos y fuentes

Se evaluarán fuentes como OpenFootball, StatsBomb Open Data, football-data.org, datasets abiertos como 11footy y fuentes públicas complementarias. Para cuotas se investigarán proveedores con planes gratuitos y condiciones compatibles; también se contempla captura manual para el prototipo.

Cada proveedor debe documentarse con:
- Cobertura real.
- Frecuencia de actualización.
- Campos disponibles.
- Límites y rate limits.
- Licencia y condiciones de uso.
- Restricciones de almacenamiento, redistribución y entrenamiento.
- Identificadores externos y estrategia de mapeo.

La gratuidad no implica permiso comercial ni autorización para entrenar modelos. No se evadirán protecciones anti-bot ni se incumplirán términos de servicio. Ver `docs/data-sources/`.

## 9. Analítica y predicciones

La primera generación de modelos contempla:
- Poisson para goles.
- Dixon-Coles para marcadores de fútbol.
- Regresión logística para 1X2.
- Modelos de conteo para córners y tarjetas, si hay datos adecuados.
- Monte Carlo para escenarios y distribuciones.
- XGBoost y otros modelos supervisados solo cuando el volumen y la calidad de datos lo permitan.

La evaluación debe incluir Brier Score, Log Loss, calibración y validación temporal walk-forward. El porcentaje de aciertos no basta. Si se calculan EV, yield o ROI simulados, deben presentarse con sus supuestos, cuotas y limitaciones.

## 10. Equipos, jugadores y disponibilidad

Un equipo no se analizará únicamente por su nombre, posición o últimos resultados. Se estudiarán su forma, fuerza, calendario, rendimiento local/visitante, estadísticas y contexto competitivo.

Los jugadores tendrán perfiles por posición, minutos, titularidades, rendimiento, contribuciones ofensivas/defensivas y disciplina. La disponibilidad distinguirá, como mínimo, disponible, en duda, lesionado, suspendido, expulsado con sanción pendiente, fuera de convocatoria, convocado por selección y desconocido.

Cada noticia de disponibilidad debe registrar fuente, fecha de publicación, fecha de observación, estado de confirmación y confianza. El motor analizará el impacto de las ausencias, la calidad del reemplazo y los escenarios de alineación. No se inferirá causalidad a partir de correlaciones simples.

## 11. Seguridad y calidad

- Validar todas las entradas y datos externos.
- Mantener secretos fuera del repositorio.
- Aplicar rate limits donde corresponda.
- Usar logs estructurados sin secretos.
- Limitar tiempo, memoria y concurrencia de procesos.
- Tratar contenido externo como no confiable, especialmente al enviarlo a un LLM.
- Versionar migraciones, contratos y modelos.
- Probar lógica estadística crítica.
- No permitir que el LLM modifique probabilidades calculadas por los modelos.

## 12. Fases de implementación

1. Foundation: monorepo, convenciones, tooling y documentación.
2. Backend foundation: NestJS, SQLite, Prisma, Swagger y health checks.
3. Data Center: primeras fuentes, collectors, normalización y trazabilidad.
4. Frontend foundation: design system, navegación, dashboard y exploradores.
5. Team & Player Intelligence: perfiles, estadísticas y disponibilidad.
6. Prediction Engine: modelos iniciales, predicciones reproducibles y evaluación.
7. Lineup Simulator: escenarios de alineación y ausencias.
8. Odds Intelligence: cuotas y comparación cuando exista una fuente válida.
9. AI Analyst: Ollama e informes fundamentados.
10. Model Lab: calibración, backtesting y seguimiento.
11. Mobile: aplicación Expo conectada a la misma API.

Cada fase tendrá criterios verificables. No se avanzará solo porque el proyecto compile.

## 13. Documentación técnica

- `docs/architecture/`: arquitectura, backend, analytics y flujo de datos.
- `docs/api/`: convenciones REST y contratos internos.
- `docs/database/`: ERD, diccionario y datos temporales.
- `docs/analytics/`: features, modelos, evaluación e impacto de jugadores.
- `docs/data-sources/`: proveedores, licencias y reglas de ingestión.
- `docs/design/`: sistema visual y guías de interfaz.
- `docs/decisions/adr/`: decisiones arquitectónicas registradas.

## 14. Criterio de éxito

MatchMind será valioso si puede recopilar y normalizar datos trazables, describir correctamente el contexto de equipos y jugadores, reconocer incertidumbre y datos faltantes, generar predicciones reproducibles, evaluar su calidad históricamente y explicar sus resultados mediante una interfaz clara.

> **No queremos adivinar quién gana. Queremos entender el partido mejor que una simple tabla de resultados.**
