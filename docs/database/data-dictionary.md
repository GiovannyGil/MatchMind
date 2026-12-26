# Data Dictionary — Initial Definitions

Este diccionario establece el significado de los campos principales. El schema físico puede añadir columnas técnicas, pero no debe cambiar el significado sin documentarlo.

## Identificadores y procedencia

| Campo | Significado |
|---|---|
| `id` | Identificador interno estable |
| `provider_id` | Proveedor que originó el dato |
| `external_id` | Identificador de la entidad en el proveedor |
| `source_url` | URL de referencia, si se puede conservar |
| `published_at` | Publicación en la fuente |
| `observed_at` | Momento en que MatchMind observó el dato |
| `ingested_at` | Momento de incorporación |
| `processed_at` | Momento de transformación |
| `content_hash` | Hash del contenido raw para integridad/deduplicación |

## Fixtures

| Campo | Significado |
|---|---|
| `competition_id` | Competición |
| `season_id` | Temporada |
| `home_team_id` | Equipo local |
| `away_team_id` | Equipo visitante |
| `scheduled_at` | Inicio programado UTC |
| `status` | Estado del encuentro |
| `home_score` / `away_score` | Marcador, nullable antes de finalizar |

## Player availability

| Campo | Significado |
|---|---|
| `player_id` | Jugador |
| `team_id` | Equipo al que corresponde el registro |
| `status` | Estado normalizado |
| `reason_type` | Tipo de ausencia, si se conoce |
| `valid_from` | Inicio de vigencia conocido |
| `valid_until` | Fin de vigencia conocido, nullable |
| `estimated_return_at` | Regreso estimado, nullable |
| `confidence` | Confianza documentada, no probabilidad médica |
| `confirmation_level` | Oficial, fuente identificada, no confirmado, manual |
| `published_at` | Publicación original |
| `observed_at` | Momento de observación |

## Predictions

| Campo | Significado |
|---|---|
| `fixture_id` | Partido analizado |
| `model_version_id` | Versión del modelo |
| `prediction_cutoff` | Último instante de información permitido |
| `generated_at` | Momento de generación |
| `probabilities` | Distribuciones calculadas |
| `feature_set_version` | Versión de variables |
| `data_quality` | Calidad/cobertura y advertencias |
| `assumptions` | Supuestos explícitos |

## Convenciones

- Todas las fechas se almacenan en UTC.
- Los porcentajes se almacenan como decimales `[0,1]` o en unidades claramente documentadas; no mezclar convenciones.
- Las cuotas decimales deben ser mayores que 1.
- Los valores desconocidos son `NULL` o un estado explícito.
- Cada métrica estadística debe documentar unidad, definición y proveedor.
