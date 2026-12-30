# Data Providers

## Objetivo

Mantener un inventario auditable de fuentes de datos deportivas y sus capacidades reales.

## Fuentes candidatas

| Fuente | Posible uso | Observaciones |
|---|---|---|
| OpenFootball | Calendarios y resultados | Datos abiertos; cobertura variable |
| ESPN Public Scoreboard | Complemento de temporadas recientes ausentes en OpenFootball | Endpoint público no oficial; `NEEDS_REVIEW` (sin permiso comercial/ML/redistribución) |
| BrazilianFootball/Data | Copa do Brasil reciente | CC BY 4.0 (datos) con atribución obligatoria; `APPROVED` |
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
- **Huecos conocidos:** sin Copa Colombia ni Copa MX; sin copas nacionales 2025-26 de Inglaterra/Italia/España en OpenFootball (cubiertas parcialmente por ESPN); sin Europa League/Conference League 2025-26 en OpenFootball (cubiertas por ESPN); Copa do Brasil solo 2023 y 2025 en OpenFootball (2024 y 2026 vienen de BrazilianFootball/Data); Copa Argentina solo 2023 en OpenFootball (2024-2026 vienen de ESPN); National League solo 2024-25 y 2025-26; Serie C solo 2024-25 (sin fuente reciente para `it.3a/b/c`); huecos de temporadas en ligas inglesas/españolas/italianas. `openfootball/copa-libertadores` es un archivo legado y `openfootball/copa-sudamericana` contiene datos no relacionados (Bélgica): no se usan.

## Proveedor complementario: ESPN Public Scoreboard (`espn_public`)

- **Nombre y URL oficial:** ESPN Soccer (`https://www.espn.com/soccer/`). Endpoint público de marcadores JSON (`site.api.espn.com`, `dates=YYYY&limit=1000`), sin API key.
- **Tipo de fuente:** API pública no oficial; puede cambiar sin aviso.
- **Licencia/decisión:** uso público de ESPN no documentado como licencia abierta. Estado `NEEDS_REVIEW`; `commercialUseAllowed=false`, `mlTrainingAllowed=false`, `redistributionAllowed=false` hasta revisión legal.
- **Método de adquisición:** consultas HTTP por competición y año; los JSON originales se guardan en `data/raw/espn_public/`.
- **Cobertura:** 19 competiciones y 29 temporadas recientes ausentes en OpenFootball: `en.3` (2026-27), `en.4` (2026-27), `en.5` (2026-27), `en.fa.cup` (2025-26, 2026-27), `en.efl.cup` (2025-26, 2026-27), `es.2` (2026-27), `es.cup` (2025-26, 2026-27), `it.2` (2026-27), `it.cup` (2025-26, 2026-27), `mx.1` (2025-26, 2026-27), `mx.2` (2025-26, 2026-27), `br.2` (2026), `ar.1` (2026), `ar.cup` (2024, 2025, 2026), `co.1` (2026), `uefa.cl` (2026-27), `uefa.el` (2025-26, 2026-27), `uefa.conf` (2025-26, 2026-27) y `copa.s` (2026). No reemplaza temporadas ya presentes en OpenFootball.
- **Campos disponibles:** fecha/hora UTC, equipos, marcador final (sin tanda de penales), estado, ronda/fase cuando existe.
- **Campos no disponibles:** país de equipos internacionales, xG, alineaciones, eventos, cuotas.
- **Normalización:** IDs estables `team:espn:{teamId}` y `fixture:espn:{competición}:{eventId}`; estados finalizados (`completed`, `STATUS_FINAL*`, `STATUS_FULL_TIME`), programados sin marcador; aplazados/cancelados/abandonados/suspendidos se omiten como incidencias.
- **Verificación:** dry-run/importación real `ing_bec94270-e6e0-4728-ab1f-2a36476ca41d`: 43 archivos, 19 competiciones, 29 temporadas, 6.802 partidos leídos (5.083 finalizados, 1.700 programados), 6.783 insertados, 226 omitidos, 19 incidencias `MATCH_POSTPONED`.

## Proveedor complementario: BrazilianFootball/Data (`brazilianfootball_data`)

- **Nombre y URL oficial:** `https://github.com/BrazilianFootball/Data`.
- **Tipo de fuente:** repositorio GitHub con archivos JSON procesados (`results/processed/CdB_{year}_games.json`).
- **Licencia/decisión:** CC BY 4.0 para los datos (MIT para el código); atribución obligatoria a BrazilianFootball/Data; `APPROVED` con uso comercial, ML y redistribución permitidos bajo atribución.
- **Método de adquisición:** descarga HTTP de archivos crudos; originales en `data/raw/brazilianfootball_data/`.
- **Cobertura:** Copa do Brasil (`br.cup`) temporadas 2024 y 2026, ausentes en OpenFootball (2025 ya existe y no se toca).
- **Campos disponibles:** fecha/hora local de Brasilia (convertida a UTC-3), equipos (`Equipo / UF` normalizado a `Equipo UF`), marcador publicado, ronda/fase.
- **Limitaciones:** no separa tanda de penales; empates conservan el marcador publicado; posibles colisiones de alias por variantes con tilde (5 incidencias `TEAM_ALIAS_COLLISION` en la importación real).
- **Normalización:** IDs `team:bra:{slug}` y `fixture:brazilianfootball:br.cup:{temporada}:{gameCode}`.
- **Verificación:** importación real `ing_690ffbb4-730b-4aa0-8c19-48842cea2d2e`: 2 archivos, 1 competición, 2 temporadas, 282 partidos leídos (277 finalizados), 277 insertados, 58 omitidos, 5 incidencias.

## Estado actual agregado

Tras importar OpenFootball (179 temporadas) y ambos proveedores complementarios (31 temporadas): **29 competiciones, 210 temporadas, 1.824 equipos, 62.821 partidos (57.633 finalizados y 5.188 programados), 224 archivos crudos y 13 ejecuciones**. Las competiciones se reutilizan entre proveedores por `external_id` para evitar duplicados.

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
