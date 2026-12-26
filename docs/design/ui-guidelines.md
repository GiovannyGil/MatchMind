# UI Guidelines

## Navegación propuesta

- Dashboard
- Football Explorer
- Matches
- Teams
- Players
- Prediction Center
- Lineup Simulator
- Data Center
- Model Lab
- AI Analyst
- Settings (cuando corresponda)

La navegación puede ajustarse tras validar los flujos de uso.

## Dashboard

Debe priorizar:
- próximos partidos;
- análisis recientes;
- calidad y actualización de datos;
- estado de proveedores;
- actividad del motor;
- métricas de rendimiento del modelo.

No convertirlo en un tablero de cuotas ni saturarlo con tarjetas.

## Match Center

Debe agrupar:
1. contexto del encuentro;
2. forma y fuerza de equipos;
3. plantilla y disponibilidad;
4. alineaciones;
5. estadísticas comparativas;
6. predicciones;
7. escenarios;
8. fuentes, timestamps y advertencias.

## Team Center

Debe mostrar tabla/competición, forma, local/visitante, tendencias, plantilla y estado de disponibilidad.

## Player Center

Debe adaptar las métricas a la posición. Siempre indicar competición, temporada, minutos y tamaño de muestra.

## Estados

Toda pantalla que dependa de datos debe contemplar:
- loading;
- empty;
- partial data;
- stale data;
- error;
- success.

Los datos desactualizados deben identificarse, no mostrarse como actuales.

## Lenguaje

La interfaz debe ser clara y precisa. Preferir “probabilidad estimada por el modelo” a “probabilidad real”. Preferir “no hay información confirmada” a inferir disponibilidad.
