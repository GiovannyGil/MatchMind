# Model Evaluation

## Objetivo

Medir si las probabilidades de MatchMind son confiables y si mantienen rendimiento fuera de muestra.

## Métricas principales

- **Brier Score:** error cuadrático de probabilidades.
- **Log Loss:** penaliza predicciones probabilísticas incorrectas con mayor severidad.
- **Calibration:** compara probabilidades pronosticadas con frecuencias observadas.
- **Accuracy:** métrica complementaria, nunca suficiente por sí sola.
- **ROI/Yield simulado:** solo si existen cuotas históricas válidas, timestamp correcto y reglas de mercado documentadas.

## Validación temporal

Usar walk-forward o expanding window. Nunca hacer un split aleatorio que permita entrenar con partidos futuros y evaluar en el pasado.

## Segmentación

Evaluar por:
- competición;
- temporada;
- mercado;
- local/visitante cuando corresponda;
- rango de probabilidad;
- periodo temporal;
- cobertura/calidad de datos.

No publicar conclusiones de segmentos con muestras insuficientes sin advertencia.

## Baselines y comparación

Comparar contra:
- frecuencia histórica/base rate;
- baseline simple de competición;
- modelo anterior;
- probabilidades de mercado sin margen, si están disponibles y son comparables.

## ROI simulado

Debe incluir:
- cuotas disponibles en el instante de decisión;
- reglas de liquidación;
- tratamiento de cuotas faltantes;
- stake fijo o política definida;
- comisión/margen cuando aplique;
- tamaño de muestra;
- intervalos de incertidumbre.

No seleccionar retrospectivamente solo predicciones exitosas ni optimizar parámetros sobre el mismo periodo usado para reportar resultados.

## Criterios de publicación

Una predicción puede ocultarse o marcarse como experimental si:
- el modelo no está calibrado;
- la muestra es insuficiente;
- faltan datos críticos;
- la alineación/availability tiene incertidumbre elevada;
- la fuente de cuotas no es reciente.
