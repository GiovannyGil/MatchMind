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
