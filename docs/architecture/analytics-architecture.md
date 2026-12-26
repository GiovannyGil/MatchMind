# Analytics Architecture

## Propósito

Definir la organización interna del motor Python que transforma datos deportivos en indicadores, escenarios y estimaciones probabilísticas.

## Capas

1. **Ingestion:** descarga/captura de datos desde proveedores autorizados.
2. **Parsing:** convierte formatos externos a estructuras intermedias.
3. **Normalization:** resuelve equipos, jugadores, competiciones y unidades.
4. **Validation:** valida integridad, rangos, fechas y consistencia.
5. **Domain datasets:** construye conjuntos normalizados y temporales.
6. **Feature engineering:** calcula variables disponibles al instante de predicción.
7. **Modeling:** entrena y ejecuta modelos.
8. **Simulation:** genera distribuciones de escenarios.
9. **Evaluation:** mide calidad y calibración.
10. **Reporting:** produce resultados estructurados para NestJS y el AI Analyst.

## Paquete

```text
apps/analytics/src/matchmind/
├── ingestion/
├── parsing/
├── normalization/
├── validation/
├── team_intelligence/
├── player_intelligence/
├── availability/
├── lineups/
├── feature_engineering/
├── prediction/
├── simulation/
├── evaluation/
├── reporting/
└── ai/
```

## Reglas científicas

- Ninguna feature puede utilizar información publicada después del instante de predicción.
- Los datos faltantes no se reemplazan silenciosamente por valores inventados.
- Cada feature documenta definición, unidad, ventana temporal y fuente.
- Los modelos guardan versión, parámetros, dataset y fecha de entrenamiento.
- Los resultados guardan versión de modelo y snapshot/identificador de features.
- La validación principal es temporal (walk-forward).
- Se evalúa por competición, mercado y periodo cuando el tamaño muestral lo permite.
- Las probabilidades deben estar calibradas antes de usarse en análisis de valor esperado.
- Un LLM no calcula ni modifica las probabilidades oficiales.

## Dependencias

Pandas, NumPy, SciPy, scikit-learn, Statsmodels y XGBoost se incorporan según la necesidad real. HTTPX y BeautifulSoup son preferibles para adquisición HTTP; Playwright queda como último recurso y solo para acceso permitido.

## Artefactos

Los datasets, snapshots y modelos se almacenan bajo `data/` y se excluyen de Git salvo pequeños fixtures de prueba con licencia clara. Los metadatos y hashes deben poder versionarse.
