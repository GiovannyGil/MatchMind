# Backend Architecture

## Objetivo

Definir NestJS como backend principal y Python como motor de análisis especializado, evitando duplicación de responsabilidades.

## NestJS

NestJS expone REST bajo `/api/v1` y contiene módulos de dominio.

Módulos previstos:
- `competitions`
- `seasons`
- `teams`
- `players`
- `fixtures`
- `statistics`
- `lineups`
- `availability`
- `providers`
- `ingestion`
- `analysis`
- `predictions`
- `markets`
- `odds`
- `evaluations`
- `model-versions`
- `system`
- `auth` y `users` cuando exista necesidad multiusuario.

Cada módulo separará controllers, services, DTOs, acceso a persistencia y tests cuando el tamaño lo justifique. Los controllers no deben contener lógica de negocio compleja.

## API REST

- Prefijo: `/api/v1`.
- Documentación: Swagger/OpenAPI.
- Validación: DTOs y `ValidationPipe` global.
- Serialización consistente.
- Paginación explícita para colecciones.
- Filtros y ordenamientos con allowlist.
- Errores normalizados.
- Fechas en UTC ISO 8601.
- No exponer rutas internas del sistema de archivos.

## Python worker

Python se organiza como paquete instalable dentro de `apps/analytics`. Sus responsabilidades:
- importar y validar fuentes;
- normalizar datos;
- calcular features;
- generar predicciones;
- ejecutar simulaciones;
- evaluar modelos;
- producir informes estructurados.

FastAPI no es necesario inicialmente. Se añadirá solo si una necesidad concreta requiere inferencia síncrona HTTP u otra interfaz de servicio.

## Persistencia

Prisma/SQLite será la persistencia inicial de NestJS. Python no debe abrir conexiones de escritura a las mismas tablas operativas. Los contratos de jobs y resultados son el límite de integración.

## Errores y observabilidad

- Errores internos no deben filtrarse completos al cliente.
- Registrar `correlation_id`, módulo, operación y duración.
- Nunca registrar tokens, contraseñas ni secretos.
- Los fallos de proveedores deben conservar proveedor, etapa y código de error.
- Las tareas deben ser idempotentes cuando sea posible.

## Seguridad

- Validar y limitar payloads.
- Aplicar rate limiting en endpoints expuestos.
- CORS restrictivo según el entorno.
- Secretos por variables de entorno.
- No ejecutar comandos arbitrarios provenientes de solicitudes.
- No aceptar rutas de archivos arbitrarias desde el cliente.
- Proteger operaciones administrativas.
- Tratar datos de proveedores como entrada no confiable.

## Pruebas

- Unit tests para servicios y reglas.
- Integration tests para persistencia y módulos.
- Contract tests para NestJS/Python.
- E2E para flujos críticos.
