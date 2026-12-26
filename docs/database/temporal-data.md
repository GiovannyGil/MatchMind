# Temporal Data and Point-in-Time Correctness

## Problema

Una predicción histórica solo puede utilizar información que MatchMind habría conocido en el momento en que se generó. Utilizar datos actualizados posteriormente provoca data leakage y produce evaluaciones artificialmente optimistas.

## Tiempos que deben distinguirse

- `event_at`: momento en que ocurrió el evento deportivo.
- `published_at`: momento en que la fuente publicó la información.
- `observed_at`: momento en que MatchMind la detectó.
- `ingested_at`: momento en que se incorporó.
- `processed_at`: momento en que se transformó.
- `prediction_cutoff`: límite de información permitido para una predicción.

## Regla de elegibilidad

Para una predicción con cutoff `T`, una observación solo puede utilizarse si se puede demostrar que era conocida antes o en `T`. Como regla conservadora, usar `observed_at <= T`; si `observed_at` no existe, no asumir que el dato era conocido.

## Ejemplos

- Una lesión publicada después del cutoff no puede incorporarse a la predicción histórica.
- Una alineación confirmada publicada una hora antes del partido no puede utilizarse en una predicción hecha el día anterior.
- El marcador final no puede formar parte de features previas al partido.
- Una estadística corregida posteriormente no debe sobrescribir silenciosamente el snapshot histórico utilizado.

## Snapshots

Las predicciones deben guardar una referencia a la versión/snapshot de features. Cuando sea viable, guardar también hashes de los datos de entrada y versiones de normalización.

## Backtesting

Usar walk-forward:
1. Entrenar con periodos anteriores.
2. Predecir un periodo posterior.
3. Avanzar la ventana temporal.
4. Repetir.
5. Agregar métricas sin mezclar información futura.

Documentar cómo se manejan partidos aplazados, cancelados, cambios de horario y temporadas incompletas.
