# ADR-0004: Local-first y presupuesto inicial de cero

- Estado: Accepted
- Fecha: 2026-12-26

## Contexto

MatchMind es un proyecto de investigación y desarrollo personal. La infraestructura no debe ser una barrera de entrada ni un costo obligatorio.

## Decisión

Todo el MVP debe ejecutarse en la máquina del desarrollador con herramientas gratuitas. No se contrata ninguna API paga ni servicio cloud como requisito. Los datos, artefactos y modelos permanecen en `data/`, fuera de Git.

## Alternativas consideradas

- Hosting gestionado y bases de datos en la nube.
- APIs de pago de datos deportivos.
- Infraestructura en contenedores desde el inicio.

## Consecuencias

- La ejecución y las pruebas son locales y reproducibles.
- Docker, PostgreSQL gestionado o workers distribuidos quedan como evolución opcional justificada por necesidad real.
- Las fuentes de datos deben evaluarse también por licencia y costo.

## Referencias

- `README.md` sección 18.
- `docs/architecture/system-overview.md`
