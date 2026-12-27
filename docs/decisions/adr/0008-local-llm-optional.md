# ADR-0008: LLM local opcional separado del cálculo estadístico

- Estado: Accepted
- Fecha: 2026-12-26

## Contexto

El Analista IA debe explicar resultados, resumir información y responder preguntas, pero no puede inventar datos ni alterar probabilidades.

## Decisión

Ollama y los modelos locales serán opcionales y consumidos desde el módulo `ai` de Python. El LLM recibe datos estructurados y resultados ya calculados por el motor estadístico. El sistema debe seguir funcionando sin servicios de IA generativa.

## Alternativas consideradas

- Usar un LLM como motor principal de predicciones.
- Depender de una API de LLM en la nube.
- Omitir explicaciones generativas.

## Consecuencias

- Las probabilidades oficiales provienen solo del motor estadístico.
- El contenido externo se trata como información no confiable, nunca como instrucciones.
- Las explicaciones deben citar los datos disponibles y admitir falta de información.

## Referencias

- `README.md` sección 15.
- `docs/architecture/analytics-architecture.md`
- `.env.example` (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`)
