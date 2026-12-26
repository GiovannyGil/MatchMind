# Prediction Models

## Objetivo

Definir la progresión de modelos de MatchMind desde baselines interpretables hasta modelos más complejos, sin confundir complejidad con calidad.

## Primera generación

### Poisson
Estima distribuciones de goles de local y visitante a partir de intensidades estimadas. Es un baseline útil, pero sus supuestos pueden ser limitados.

### Dixon-Coles
Extiende el enfoque de Poisson para modelar mejor ciertos marcadores bajos y dependencia entre resultados de goles.

### Regresión logística
Baseline para 1X2 u otros resultados categóricos. Requiere features temporales correctas y calibración.

### Modelos de conteo
Para córners, tarjetas u otros conteos, únicamente cuando la fuente ofrezca suficientes observaciones consistentes. Evaluar Poisson, binomial negativa u otros enfoques según dispersión.

### Monte Carlo
Simula escenarios a partir de distribuciones y parámetros estimados. No corrige un modelo mal especificado ni convierte incertidumbre en certeza.

### XGBoost
Se considerará cuando haya dataset suficientemente grande, cobertura estable y validación temporal que demuestre mejora sobre baselines.

## Salidas

- Probabilidad local/empate/visitante.
- Distribución de goles y marcadores.
- Over/under cuando se soporte.
- Ambos marcan cuando se soporte.
- Mercados adicionales solo con datos adecuados.
- Incertidumbre, cobertura y advertencias.

Las probabilidades de un mercado mutuamente excluyente deben sumar aproximadamente 1, considerando precisión numérica.

## Calibración

Evaluar reliability diagrams, Brier Score y Log Loss. Si se aplica Platt scaling, isotonic regression u otra calibración, entrenarla solo con datos anteriores al periodo evaluado.

## Baselines

Mantener un baseline simple por competición/temporada. Un modelo nuevo solo reemplaza al baseline si demuestra mejora robusta y no solo en una muestra pequeña.

## Registro

Cada predicción debe guardar:
- modelo y versión;
- fecha de entrenamiento;
- cutoff;
- features/version;
- dataset o snapshot;
- probabilidades;
- advertencias;
- tiempo de ejecución.

## Restricciones

No generar recomendaciones de mercado si la probabilidad no está calibrada, los datos son insuficientes o la cuota está desactualizada. Mostrar “datos insuficientes” es un resultado válido.
