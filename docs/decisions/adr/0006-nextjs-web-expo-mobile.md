# ADR-0006: Next.js para web y Expo para móvil futuro

- Estado: Accepted
- Fecha: 2026-12-26

## Contexto

La interfaz principal será una aplicación web responsive y, más adelante, una aplicación móvil que consuma los mismos contratos de la API.

## Decisión

Usar Next.js con React y TypeScript para la web. Reservar `apps/mobile` para React Native + Expo y desarrollarla después de consolidar la web, reutilizando contratos y validaciones compatibles sin duplicar lógica de negocio.

## Alternativas consideradas

- Aplicación de página única separada.
- Desarrollo móvil primero.
- Web y móvil en proyectos sin tipos compartidos.

## Consecuencias

- La web queda preparada para Server/Client Components y renderizado estático.
- La app móvil no se crea como servicio vacío hasta iniciar su fase.
- Los cálculos críticos permanecen en el backend y Python.

## Referencias

- `README.md` secciones 3 y 20.
- `docs/design/ui-guidelines.md`
- `apps/web/`
