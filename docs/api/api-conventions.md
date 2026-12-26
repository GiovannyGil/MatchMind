# API Conventions

## Base

- REST bajo `/api/v1`.
- JSON UTF-8.
- Fechas ISO 8601 en UTC.
- IDs internos opacos y estables.
- OpenAPI/Swagger como contrato visible.
- Validación estricta de query, params y body.

## Recursos

Usar nombres plurales:
- `/competitions`
- `/teams`
- `/players`
- `/fixtures`
- `/predictions`
- `/analysis-jobs`

## Paginación

Las colecciones deben definir una estrategia consistente (`limit` + `cursor` o `page` + `pageSize`). La elección final se fijará al implementar el primer endpoint y se mantendrá uniforme.

## Filtros

- Solo permitir campos conocidos.
- Validar formatos y límites.
- No interpolar directamente valores del usuario en consultas.
- Definir orden por defecto estable.

## Errores

Formato recomendado:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "details": [],
    "correlationId": "..."
  }
}
```

No devolver stack traces, secretos ni detalles internos al cliente.

## Jobs asíncronos

Crear un trabajo devuelve su ID y estado. El cliente consulta `/analysis-jobs/{id}` y posteriormente obtiene el resultado. El endpoint debe documentar estados y errores.

## Seguridad

CORS por entorno, límites de tamaño, rate limiting cuando corresponda, validación de origen y autorización para operaciones administrativas. Nunca exponer endpoints internos de workers al navegador.
