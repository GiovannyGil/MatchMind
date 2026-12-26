# Data Flow

## Objetivo

Documentar el recorrido de un dato desde su origen hasta su uso en una predicción.

## Flujo de ingestión

```text
Provider
  -> Collector
  -> Raw snapshot
  -> Parser
  -> Normalizer
  -> Validator
  -> Internal entity / dataset
  -> Feature engineering
  -> Model
  -> Prediction result
  -> NestJS persistence
  -> Web / Mobile
```

## Etapas

### 1. Provider registry

Cada proveedor tiene configuración, licencia, límites, cobertura, estado y adaptador.

### 2. Collector

Obtiene datos usando mecanismos compatibles con las condiciones del proveedor. Debe respetar rate limits, timeout, reintentos y políticas de acceso.

### 3. Raw snapshot

Conservar la respuesta original cuando la licencia lo permita. Registrar:
- provider;
- external identifier;
- retrieved_at;
- published_at si se conoce;
- content hash;
- formato;
- referencia de almacenamiento;
- licencia/retención aplicable.

No guardar secretos, cookies de sesión ni datos personales innecesarios.

### 4. Parser

Convierte el formato externo a una representación intermedia. Los errores de parseo se registran, no se descartan silenciosamente.

### 5. Normalizer

Mapea identificadores externos a IDs internos. Debe poder resolver alias y evitar duplicados. Los casos ambiguos requieren revisión o una regla documentada.

### 6. Validator

Comprueba rangos, tipos, relaciones, fechas y consistencia. Los datos inválidos se ponen en cuarentena o se rechazan con motivo.

### 7. Feature engineering

Construye features usando únicamente información conocida en el `prediction_cutoff`.

### 8. Prediction

Ejecuta una versión identificable del modelo y produce probabilidades, intervalos/indicadores de incertidumbre y metadatos.

### 9. Presentation

NestJS expone resultados con sus limitaciones, calidad de datos y fecha de actualización. La interfaz nunca debe ocultar que falta información relevante.

## Fechas temporales

Distinguir:
- `event_at`: cuándo ocurrió el hecho deportivo;
- `published_at`: cuándo la fuente publicó el dato;
- `observed_at`: cuándo MatchMind lo observó;
- `ingested_at`: cuándo se incorporó;
- `processed_at`: cuándo se transformó.

Para backtesting, usar el conocimiento disponible en el momento, no el estado actual reconstruido retrospectivamente.

## Idempotencia y duplicados

La clave de idempotencia se construye con proveedor, identificador externo y tipo/versión de recurso cuando sea posible. Si el proveedor no tiene IDs estables, se usa una estrategia de matching documentada y se conservan las decisiones de resolución.
