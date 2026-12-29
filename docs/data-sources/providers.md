# Data Providers

## Objetivo

Mantener un inventario auditable de fuentes de datos deportivas y sus capacidades reales.

## Fuentes candidatas

| Fuente | Posible uso | Observaciones |
|---|---|---|
| OpenFootball | Calendarios y resultados | Datos abiertos; cobertura variable |
| StatsBomb Open Data | Eventos, alineaciones y estadísticas en competiciones seleccionadas | Revisar atribución y términos |
| football-data.org | Fixtures, resultados, tablas de competiciones soportadas | Plan gratuito limitado y API key |
| 11footy | Dataset histórico amplio | Licencia CC BY-NC; revisar antes de cualquier uso comercial |
| Fuentes públicas | Noticias, lesiones y novedades | Verificar credibilidad y fecha |
| APIs de cuotas | Cuotas y mercados | Verificar mercados, operadores, regiones y límites del tier gratuito |
| Captura manual | Datos faltantes puntuales | Debe registrar usuario/fecha/fuente |

Esta lista es un punto de investigación, no una afirmación de que cada fuente ofrezca todos los campos o permita cualquier uso.

## Proveedor integrado: OpenFootball

- **Nombre y URL oficial:** OpenFootball (`https://github.com/openfootball`). Recursos consumidos: `football.json` (JSON) y archivos Football.TXT de `south-america`, `champions-league`, `england`, `espana`, `italy`, `world` y `world.more` (rama `master`).
- **Tipo de fuente:** datasets abiertos versionados en GitHub; no se scrapea HTML.
- **Licencia:** CC0-1.0. Uso comercial, entrenamiento ML y redistribución permitidos.
- **Método de adquisición:** descarga HTTP de archivos crudos (`raw.githubusercontent.com`) con User-Agent configurable y reintentos limitados; los originales se guardan en `data/raw/openfootball/{season}/{competition}.{json|txt}`.
- **Cobertura:** 29 competiciones y 179 temporadas en el catálogo de `apps/analytics/src/matchmind/ingestion/providers/openfootball/catalog.py`: ligas, copas y competiciones internacionales de Colombia, Brasil, Argentina, México, España, Italia (incluida Serie C 2024-25) e Inglaterra (incluida National League 2024-25/2025-26), más UEFA Champions/Europa/Conference League y CONMEBOL Libertadores/Sudamericana. La tabla detallada por competición y temporada está en el README §28.1.
- **Campos disponibles:** competición, temporada, ronda/fase, fecha, hora (cuando existe), local, visitante, marcador final (prefiriendo 90 minutos cuando la fuente separa prórroga/penales), marcador al descanso (cuando existe) y sede (solo Football.TXT cuando existe).
- **Campos no disponibles:** xG, tiros, posesión, eventos, alineaciones, lesiones, sanciones, cuotas y estadísticas individuales.
- **Huecos conocidos:** sin Copa Colombia ni Copa MX; sin copas nacionales 2025-26 de Inglaterra/Italia/España; sin Europa League/Conference League 2025-26; Copa do Brasil solo 2023 y 2025; Copa Argentina solo 2023; National League solo 2024-25 y 2025-26 (temporadas anteriores vacías en la fuente); Serie C solo 2024-25; huecos de temporadas en ligas inglesas/españolas/italianas. `openfootball/copa-libertadores` es un archivo legado y `openfootball/copa-sudamericana` contiene datos no relacionados (Bélgica): no se usan.

## Registro obligatorio por proveedor

- Nombre y URL oficial.
- Tipo de fuente.
- Contacto/documentación.
- Cobertura de competiciones.
- Campos disponibles.
- Granularidad histórica.
- Frecuencia de actualización.
- Rate limits.
- Autenticación.
- Licencia.
- Uso comercial permitido o prohibido.
- Uso para entrenamiento ML permitido o prohibido.
- Redistribución permitida o prohibida.
- Retención/caché permitida.
- Método de adquisición aprobado.
- Última revisión de condiciones.

## Selección

Preferir, en orden:
1. datasets y archivos abiertos;
2. APIs oficiales o documentadas;
3. endpoints estructurados cuyo uso esté permitido;
4. HTTP scraping respetuoso si los términos lo permiten;
5. Playwright solo cuando sea necesario y permitido;
6. captura manual como respaldo.

No evadir CAPTCHA, autenticación, paywalls ni protecciones anti-bot.

## Calidad

Un proveedor no se integra solo por tener muchos datos. Debe tener definiciones comprensibles, cobertura adecuada, estabilidad y condiciones de uso compatibles.
