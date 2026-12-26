# Data Licensing and Compliance

## Principio

Que un dato sea visible públicamente o que una API tenga un plan gratuito no significa que pueda almacenarse, redistribuirse, utilizarse para entrenar modelos o incorporarse a un producto comercial sin restricciones.

## Revisión por fuente

Antes de integrar un proveedor, registrar:
- licencia del dataset;
- términos de servicio;
- permiso de uso personal;
- permiso de uso comercial;
- permiso de entrenamiento de modelos;
- permiso de redistribución;
- requisitos de atribución;
- restricciones de scraping;
- límites de almacenamiento y retención.

## Fuentes conocidas para evaluación

- StatsBomb Open Data: revisar licencia y requisitos de atribución del repositorio/dataset.
- OpenFootball: revisar licencia del repositorio concreto y del contenido.
- football-data.org: revisar términos de API y límites del plan.
- 11footy: se ha identificado licencia CC BY-NC 4.0; no utilizar en producto comercial sin permiso adicional.
- Football-Data.co.uk: sus condiciones publicadas restringen ciertos usos automatizados/comerciales y entrenamiento; no usar como fuente de entrenamiento del proyecto sin revisión y autorización expresa.

Las condiciones pueden cambiar. Esta documentación no sustituye la lectura de la licencia vigente antes de cada integración.

## Registro de aprobación

Cada proveedor debe tener una ficha con:
- `reviewed_at`;
- `reviewed_by`;
- versión/enlace de términos;
- usos aprobados;
- usos prohibidos;
- restricciones técnicas;
- decisión: `APPROVED`, `RESTRICTED`, `REJECTED`, `NEEDS_REVIEW`.

## Regla de bloqueo

Si no se conoce la licencia o el permiso aplicable, no incorporar el dataset a entrenamiento ni redistribuirlo. Mantenerlo fuera del pipeline hasta resolver la revisión.
