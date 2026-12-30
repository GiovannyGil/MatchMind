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
- OpenFootball: CC0-1.0 en los repositorios y archivos usados; uso comercial, ML y redistribución permitidos. `APPROVED`.
- ESPN Public Scoreboard (`espn_public`): endpoint público no oficial; no hay licencia abierta documentada para los datos. Estado `NEEDS_REVIEW`; `commercialUseAllowed=false`, `mlTrainingAllowed=false`, `redistributionAllowed=false`. No usar para producto comercial ni entrenamiento ML hasta revisión legal.
- BrazilianFootball/Data (`brazilianfootball_data`): datos CC BY 4.0 y código MIT; atribución obligatoria a BrazilianFootball/Data (`https://github.com/BrazilianFootball/Data`). Uso comercial, ML y redistribución permitidos con atribución. `APPROVED`.
- football-data.org: revisar términos de API y límites del plan.
- 11footy: se ha identificado licencia CC BY-NC 4.0; no utilizar en producto comercial sin permiso adicional.
- Football-Data.co.uk: sus condiciones publicadas restringen ciertos usos automatizados/comerciales y entrenamiento; no usar como fuente de entrenamiento del proyecto sin revisión y autorización expresa.
- `Football-Data.co.uk` y `oladeeayo/open-matchday` (sin LICENSE explícita; restringido a uso informativo/de investigación/no comercial): no adoptados como proveedores.
- `openfootball/copa-libertadores` y `openfootball/copa-sudamericana`: descartados por calidad/contenido no relacionado (ver `providers.md`).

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
