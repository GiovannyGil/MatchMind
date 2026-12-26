# Database ERD — Logical Model

## Objetivo

Describir el modelo lógico inicial. No sustituye el schema físico de Prisma; este se implementará después de validar campos y relaciones.

## Dominios y entidades

### Competición
- `competitions`
- `seasons`
- `standings` (si la fuente lo proporciona)

Una competición tiene muchas temporadas. Una temporada pertenece a una competición.

### Equipos y jugadores
- `teams`
- `players`
- `player_team_history`

El historial de equipo debe ser temporal. No asumir que el equipo actual es el equipo al que pertenecía un jugador en un partido histórico.

### Partidos
- `fixtures`
- `match_statistics`
- `player_match_statistics`

Un partido pertenece a una temporada/competición y referencia equipos local y visitante. Las estadísticas deben indicar proveedor y definición cuando sea necesario.

### Disponibilidad y alineaciones
- `player_availability`
- `player_injuries`
- `player_suspensions`
- `lineups`
- `lineup_players`
- `formations`
- `lineup_scenarios`

Disponibilidad y alineaciones son temporales y específicas para un partido o periodo. Distinguir confirmado, probable, desconocido e histórico.

### Proveedores
- `providers`
- `provider_mappings`
- `raw_data_records`

Permiten mapear IDs externos y conservar procedencia.

### Análisis
- `analysis_jobs`
- `predictions`
- `prediction_features`
- `model_versions`
- `prediction_evaluations`

Una predicción referencia partido, modelo, cutoff temporal y calidad de datos. La evaluación se registra después del evento.

### Cuotas
- `markets`
- `market_selections`
- `odds_snapshots`

Cada cuota debe guardar proveedor, selección, cuota decimal, timestamp y contexto del mercado.

## Relaciones principales

```text
competition 1---N season
season      1---N fixture
team        1---N fixture (home/away roles)
player      1---N player_team_history
team        1---N player_team_history
fixture     1---N match_statistics
fixture     1---N lineups
lineup      1---N lineup_players
player      1---N player_availability
player      1---N player_injuries
player      1---N player_suspensions
provider    1---N provider_mappings
provider    1---N raw_data_records
fixture     1---N predictions
model_version 1---N predictions
prediction  1---N prediction_features
prediction  1---N prediction_evaluations
fixture     1---N odds_snapshots
```

## Reglas de integridad

- IDs internos estables.
- Unicidad de mappings por proveedor y tipo de entidad cuando aplique.
- Índices por fixture, team, player, competition, season y timestamps consultados frecuentemente.
- Restricciones de rango para probabilidades y cuotas.
- Fechas UTC.
- No borrar datos históricos referenciados por predicciones.
- Soft delete solo cuando exista una necesidad de negocio; no usarlo indiscriminadamente.

## Decisiones pendientes para el schema físico

- Estrategia definitiva de IDs (UUID/CUID).
- Precisión numérica para cuotas y métricas.
- Particionamiento futuro si se migra a PostgreSQL.
- Política de retención de raw data según licencia.
- Estrategia para eventos detallados de partido.
