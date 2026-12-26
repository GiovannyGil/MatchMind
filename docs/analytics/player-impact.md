# Player Impact Analysis

## Objetivo

Estimar cómo la presencia, ausencia o sustitución de jugadores puede cambiar el rendimiento esperado de un equipo y las probabilidades de un partido.

## No usar puntuaciones arbitrarias

No asignar un peso fijo a un jugador solo por reputación, precio o goles. El impacto debe derivarse de indicadores observables y modelos evaluados.

## Dimensiones

1. **Contribution:** participación ofensiva, defensiva y de creación.
2. **Usage:** minutos, titularidades y responsabilidad en el sistema.
3. **Replacement quality:** rendimiento y perfil del posible reemplazo.
4. **Team context:** resultados y métricas del equipo con/sin el jugador.
5. **Tactical fit:** función, posición y relaciones con compañeros.
6. **Opponent/context:** calidad del rival, localía, competición y estado del partido.

## Riesgo de confusión

Las comparaciones con/sin jugador pueden estar sesgadas: rivales distintos, compañeros distintos, lesiones simultáneas, entrenador, calendario y estado del marcador. La correlación no demuestra causalidad.

## Enfoques progresivos

### Etapa 1: análisis descriptivo
Comparar minutos y métricas del equipo en partidos donde el jugador participó y donde no participó, controlando de forma básica el contexto y mostrando tamaño de muestra.

### Etapa 2: modelos ajustados
Usar modelos que controlen localía, rival, temporada, compañeros y otros factores observables. Aplicar regularización y shrinkage para muestras pequeñas.

### Etapa 3: escenarios
Recalcular features y predicciones bajo escenarios de disponibilidad y alineación. Cada escenario debe indicar sus supuestos.

### Etapa 4: validación
Comprobar si el impacto estimado mejora predicciones fuera de muestra. No asumir que una métrica de impacto es útil solo porque parece intuitiva.

## Salida de producto

Mostrar:
- jugador afectado;
- estado y fuente;
- rol habitual;
- reemplazo posible y certeza;
- evidencia disponible;
- cambio estimado en métricas;
- cambio en probabilidades;
- tamaño de muestra y advertencias.

Nunca presentar el escenario hipotético como alineación confirmada.
