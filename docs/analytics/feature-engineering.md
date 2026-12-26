# Feature Engineering

## Objetivo

Definir variables predictivas reproducibles, documentadas y disponibles en el instante de predicción.

## Contrato de una feature

Cada feature debe documentar:
- nombre estable;
- definición matemática;
- unidad;
- entidad (equipo, jugador, partido);
- ventana temporal;
- fuente;
- tratamiento de valores faltantes;
- instante de disponibilidad;
- versión;
- pruebas.

## Familias de features

### Equipo
- puntos por partido;
- diferencia de goles;
- goles anotados/recibidos;
- forma reciente;
- rendimiento local/visitante;
- fuerza de calendario;
- descanso;
- métricas ofensivas/defensivas disponibles.

### Jugador
- minutos recientes;
- titularidades;
- contribuciones ofensivas/defensivas;
- métricas normalizadas por 90 minutos, con cautela ante muestras pequeñas;
- carga de participación;
- disponibilidad conocida al cutoff.

### Alineación
- proporción de minutos habituales presentes;
- cambios frente a alineación habitual;
- disponibilidad de posiciones;
- experiencia conjunta, si hay datos suficientes;
- incertidumbre de alineación probable.

### Contexto
- competición y temporada;
- fase competitiva;
- localía;
- descanso;
- viajes u otros factores solo si existe información confiable.

## Reglas

- No mezclar ventanas temporales sin etiquetarlas.
- No usar datos posteriores al cutoff.
- Evitar comparar métricas de proveedores con definiciones incompatibles.
- No convertir ausencia de dato en cero.
- Evitar features que codifiquen indirectamente el resultado.
- Controlar muestras pequeñas y regresión a la media.
- Guardar versión del conjunto de features.

## Normalización

Las métricas pueden normalizarse por partido, por 90 minutos o respecto a la competición. La elección debe documentarse y considerar tamaño de muestra, posición y ritmo de competición.

## Pruebas

Cada transformación crítica tendrá pruebas con fixtures pequeños y casos límite: cero minutos, pocos partidos, datos faltantes, cambios de temporada y registros duplicados.
