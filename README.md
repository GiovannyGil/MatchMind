# MatchMind

> **Mira más allá de la puntuación.**  
> Football Intelligence & Prediction Platform.

MatchMind es una plataforma de inteligencia deportiva enfocada en el análisis profundo del fútbol, la modelación estadística y la generación de predicciones basadas en datos.

Su objetivo es recopilar, normalizar y analizar información de competiciones, equipos, jugadores, partidos, alineaciones, estadísticas y mercados deportivos para construir una visión integral de cada encuentro.

La plataforma utiliza modelos estadísticos, algoritmos de machine learning, simulaciones y modelos de lenguaje ejecutados localmente para generar análisis explicables y estimaciones probabilísticas.

**MatchMind no es una casa de apuestas ni procesa apuestas reales.** Es una herramienta de investigación, análisis y predicción que puede identificar oportunidades estadísticas y presentar sugerencias fundamentadas en los datos disponibles.

---

## 1. Visión del proyecto

Construir una plataforma de análisis futbolístico capaz de estudiar un partido desde múltiples dimensiones:

- Estado actual de los equipos.
- Rendimiento histórico y reciente.
- Calidad y disponibilidad de las plantillas.
- Rendimiento individual de los jugadores.
- Lesiones, sanciones y ausencias.
- Alineaciones y planteamientos tácticos.
- Estadísticas ofensivas y defensivas.
- Contexto competitivo.
- Probabilidades de diferentes escenarios.
- Cuotas y mercados deportivos, cuando existan datos disponibles.
- Evaluación histórica de las predicciones.

El objetivo no es limitarse a mostrar estadísticas, sino desarrollar nuestros propios mecanismos para interpretar los datos, encontrar patrones, medir incertidumbre y producir estimaciones útiles.

### 1.1. Principios fundamentales

1. **Data-driven:** las conclusiones deben sustentarse en datos.
2. **Explainability:** cada predicción debe poder explicarse.
3. **Reproducibility:** los análisis deben poder reproducirse.
4. **Modularity:** cada módulo debe tener responsabilidades delimitadas.
5. **Scalability:** la arquitectura debe permitir evolucionar sin reconstrucciones innecesarias.
6. **Local-first:** el desarrollo y la ejecución inicial deben funcionar localmente.
7. **Zero-cost initial infrastructure:** no depender de servicios pagos para el MVP.
8. **Data integrity:** conservar procedencia, fechas y calidad de los datos.
9. **Responsible predictions:** ninguna predicción debe presentarse como certeza.
10. **Separation of concerns:** la lógica de negocio, el análisis estadístico y la presentación deben permanecer separados.

---

## 2. Alcance y objetivos

### 2.1. Alcance inicial

- Deporte: fútbol.
- Cobertura objetivo: múltiples ligas, competiciones y temporadas.
- Plataforma principal: aplicación web.
- Plataforma secundaria futura: aplicación móvil.
- Idioma inicial de la interfaz: español.
- Ejecución: local en el computador del desarrollador.
- Presupuesto de infraestructura: $0 COP.
- Orientación: proyecto personal con arquitectura preparada para una posible evolución comercial.

La cobertura de competiciones dependerá de la disponibilidad, calidad, frecuencia y condiciones de uso de las fuentes de información.

No se asumirá que todas las competiciones tienen datos completos.

### 2.2. Lo que MatchMind no pretende ser

- No es una casa de apuestas.
- No administra fondos ni saldos de apuestas.
- No ejecuta apuestas automáticamente.
- No garantiza resultados.
- No presenta probabilidades como certezas.
- No depende exclusivamente de un LLM para calcular predicciones.
- No inventa estadísticas cuando una fuente no proporciona información.
- No utiliza scraping para evadir protecciones o incumplir condiciones de servicio.

---

## 3. Identidad del producto y diseño visual

### 3.1. Dirección visual

**Dark Premium — Sports Intelligence Dashboard.**

La interfaz debe transmitir tecnología, precisión, profundidad analítica y profesionalismo.

Se evitará la apariencia de una casa de apuestas tradicional o de una plantilla administrativa genérica.

Características:

- Diseño oscuro como tema predeterminado.
- Fondos grafito y azul petróleo.
- Verde eléctrico como acento principal.
- Gráficos estadísticos legibles.
- Jerarquía visual clara.
- Tarjetas informativas.
- Tablas de alta densidad de información.
- Navegación consistente.
- Animaciones sutiles.
- Transiciones cuidadas.
- Skeleton loaders.
- Estados vacíos bien diseñados.
- Responsive design.
- Accesibilidad y contraste adecuados.

### 3.2. Paleta de colores

Los siguientes valores son los tokens iniciales de diseño:

| Token | Color | Hexadecimal | Uso |
|---|---|---|---|
| Background | Grafito profundo | `#0B1015` | Fondo principal |
| Surface | Azul grafito | `#111923` | Superficies |
| Surface Elevated | Azul oscuro | `#182330` | Tarjetas elevadas |
| Border | Gris azulado | `#263442` | Bordes |
| Primary | Verde eléctrico | `#05D12E` | Acción principal |
| Primary Hover | Verde intenso | `#42D105` | Hover y énfasis |
| Secondary Accent | Verde turquesa | `#05D194` | Acentos secundarios |
| Text Primary | Blanco suave | `#F1F5F9` | Texto principal |
| Text Secondary | Gris azulado | `#94A3B8` | Texto secundario |
| Success | Verde | `#22C55E` | Estados positivos |
| Warning | Ámbar | `#F59E0B` | Advertencias |
| Danger | Rojo | `#EF4444` | Errores y estados negativos |
| Info | Azul | `#3B82F6` | Información |

Los colores semánticos de éxito, advertencia y error no deben confundirse con la identidad principal.

### 3.3. Componentes visuales

Se establecerá un sistema de diseño propio sobre componentes reutilizables.

Componentes previstos:

- Buttons.
- Inputs.
- Selects.
- Dialogs.
- Drawers.
- Tabs.
- Dropdowns.
- Tooltips.
- Badges.
- Cards.
- Data tables.
- Charts.
- Stat indicators.
- Progress indicators.
- Player cards.
- Team cards.
- Match cards.
- Probability indicators.
- Availability indicators.
- Loading states.
- Empty states.

### 3.4. Tecnologías de interfaz

- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- shadcn/ui como base personalizable.
- TanStack Query.
- Zustand.
- React Hook Form.
- Zod.
- Recharts.

La interfaz no debe contener reglas de negocio ni cálculos estadísticos críticos.

Las probabilidades y resultados deben proceder del backend.

---

## 4. Arquitectura general

MatchMind utilizará una arquitectura de monorepo con aplicaciones independientes y paquetes compartidos.

La organización debe permitir desarrollar, probar y ejecutar cada componente por separado.

### 4.1. Diagrama conceptual

```text
                         MATCHMIND
                             |
             +---------------+---------------+
             |               |               |
          WEB APP        MOBILE APP       API CLIENT
          Next.js        Expo/RN          Shared
             |               |               |
             +---------------+---------------+
                             |
                       NESTJS API
                    Backend principal
                             |
           +-----------------+------------------+
           |                 |                  |
       Business           Data              Analysis
        Logic           Management         Orchestration
           |                 |                  |
           +-----------------+------------------+
                             |
                     ANALYTICS ENGINE
                          Python
                             |
          +------------------+------------------+
          |                  |                  |
      Statistics             ML             Simulation
          |                  |                  |
          +------------------+------------------+
                             |
                       AI ANALYST
                          Ollama
                             |
                    Local Language Model
```

### 4.2. Aplicaciones principales

| Aplicación | Tecnología | Responsabilidad |
|---|---|---|
| Web | Next.js | Interfaz principal |
| Mobile | React Native + Expo | Aplicación móvil futura |
| API | NestJS | Backend principal |
| Analytics | Python | Procesamiento, análisis y ML |
| AI Runtime | Ollama | Ejecución de LLM local |

### 4.3. Comunicación entre servicios

NestJS será el punto central de entrada y administración de la plataforma.

Python será un motor de procesamiento independiente.

Flujo inicial:

1. El usuario solicita un análisis.
2. Next.js envía la solicitud a NestJS.
3. NestJS valida los parámetros.
4. NestJS registra un trabajo de análisis.
5. El worker de Python obtiene el trabajo mediante un contrato interno.
6. Python consulta los datos necesarios.
7. Python ejecuta el procesamiento y los modelos.
8. El resultado se devuelve a través del contrato interno.
9. NestJS registra y expone el resultado.
10. Next.js presenta el análisis.

Para el MVP se utilizará un mecanismo sencillo de trabajos persistidos y consulta periódica.

No se incorporará Redis, Kafka, RabbitMQ ni BullMQ hasta que exista una necesidad real.

FastAPI podrá incorporarse posteriormente si se necesita exponer un servicio interno de inferencia HTTP.

---

## 5. Monorepo y estructura del repositorio

Nombre del repositorio: `matchmind`.

Estructura objetivo:

```text
matchmind/
│
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   ├── styles/
│   │   └── public/
│   │
│   ├── mobile/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   └── services/
│   │
│   ├── api/
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   └── main.ts
│   │   └── test/
│   │
│   └── analytics/
│       ├── src/
│       │   └── matchmind/
│       │       ├── ingestion/
│       │       ├── normalization/
│       │       ├── validation/
│       │       ├── team_intelligence/
│       │       ├── player_intelligence/
│       │       ├── availability/
│       │       ├── lineups/
│       │       ├── feature_engineering/
│       │       ├── prediction/
│       │       ├── simulation/
│       │       ├── evaluation/
│       │       └── ai/
│       │
│       ├── tests/
│       ├── scripts/
│       ├── pyproject.toml
│       └── README.md
│
├── packages/
│   ├── shared-types/
│   ├── api-client/
│   ├── validation/
│   ├── ui/
│   └── config/
│
├── data/
│   ├── raw/
│   │   ├── fixtures/
│   │   ├── statistics/
│   │   ├── players/
│   │   ├── lineups/
│   │   ├── availability/
│   │   └── odds/
│   │
│   ├── processed/
│   ├── datasets/
│   ├── models/
│   ├── exports/
│   └── database/
│
├── infrastructure/
│   ├── docker/
│   ├── database/
│   └── scripts/
│
├── docs/
│   ├── architecture/
│   ├── api/
│   ├── database/
│   ├── analytics/
│   ├── data-sources/
│   ├── design/
│   └── decisions/
│
├── scripts/
├── .github/
│   └── workflows/
│
├── .env.example
├── .gitignore
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

La estructura representa el objetivo arquitectónico. Los módulos y directorios se crearán progresivamente, no todos tienen que existir en el primer commit.

### 5.1. Herramientas del monorepo

- pnpm workspaces.
- Turborepo.
- TypeScript.
- ESLint.
- Prettier.
- Ruff.
- MyPy.
- Pytest.

Cada aplicación debe mantener sus propias dependencias y configuración.

---

## 6. Backend principal: NestJS

NestJS será responsable de la lógica de negocio y la exposición de la API.

### 6.1. Responsabilidades

- Gestión de partidos.
- Gestión de equipos.
- Gestión de jugadores.
- Gestión de competiciones.
- Gestión de temporadas.
- Gestión de proveedores.
- Administración de importaciones.
- Administración de trabajos analíticos.
- Gestión de predicciones.
- Consulta de resultados.
- Gestión de mercados y cuotas.
- Administración de configuraciones.
- Autenticación y autorización cuando se incorpore el soporte multiusuario.

### 6.2. Módulos previstos

```text
apps/api/src/modules/

auth/
users/
competitions/
seasons/
teams/
players/
fixtures/
statistics/
lineups/
availability/
providers/
ingestion/
analysis/
predictions/
markets/
odds/
evaluations/
model-versions/
system/
```

Cada módulo debe separar, cuando corresponda:

- Controllers.
- Services.
- DTOs.
- Entities o modelos de persistencia.
- Repositories.
- Guards.
- Tests.

No se deben construir módulos gigantes que concentren toda la lógica de negocio.

### 6.3. API

La API inicial utilizará REST y versionado:

`/api/v1/`

Se documentará mediante Swagger/OpenAPI.

Las respuestas deben mantener formatos consistentes, validaciones estrictas y manejo centralizado de errores.

---

## 7. Motor analítico: Python

Python será el responsable de transformar datos deportivos en información estadística y predicciones.

### 7.1. Stack

- Python.
- Pandas.
- NumPy.
- SciPy.
- Scikit-learn.
- XGBoost.
- Statsmodels.
- Pydantic.
- HTTPX.
- BeautifulSoup.
- Playwright.
- Pytest.

### 7.2. Responsabilidades

- Ingestión de datos.
- Parsing.
- Normalización.
- Validación.
- Cálculo de indicadores.
- Ingeniería de características.
- Análisis de equipos.
- Análisis de jugadores.
- Análisis de disponibilidad.
- Simulaciones.
- Predicciones.
- Entrenamiento de modelos.
- Evaluación y calibración.
- Generación de informes estructurados.

### 7.3. Principios

Los modelos deben poder ejecutarse independientemente de la interfaz y del backend.

Las funciones estadísticas importantes deben tener pruebas automatizadas.

Los resultados deben guardar:

- Identificador del partido.
- Fecha de análisis.
- Versión del modelo.
- Variables utilizadas.
- Procedencia de los datos.
- Probabilidades calculadas.
- Indicadores de calidad.
- Parámetros relevantes.
- Resultado de la ejecución.

---

## 8. Data Center: adquisición y administración de datos

El Data Center será responsable de recopilar información desde diferentes fuentes.

No se dependerá de un único proveedor.

### 8.1. Fuentes candidatas

| Fuente | Uso previsto | Consideraciones |
|---|---|---|
| OpenFootball | Calendarios y resultados | Datos abiertos |
| StatsBomb Open Data | Eventos, alineaciones y estadísticas disponibles | Cobertura limitada y atribución |
| football-data.org | Fixtures, resultados y competiciones | Plan gratuito limitado |
| 11footy | Datos históricos y estadísticas | Revisar licencia CC BY-NC |
| Fuentes públicas | Información complementaria | Validar procedencia y condiciones |
| Proveedores de cuotas | Cuotas y mercados | Revisar límites del plan gratuito |
| Registro manual | Respaldo de información | Requiere trazabilidad |

Las fuentes deben evaluarse individualmente antes de integrarlas.

La gratuidad no implica automáticamente autorización para uso comercial, entrenamiento de modelos o redistribución.

### 8.2. Arquitectura de proveedores

Cada fuente debe tener un adaptador independiente.

```text
ingestion/
├── providers/
│   ├── openfootball/
│   ├── statsbomb/
│   ├── football_data/
│   ├── odds/
│   └── custom/
│
├── collectors/
├── parsers/
├── normalizers/
├── validators/
├── pipelines/
└── scheduler/
```

### 8.3. Flujo de adquisición

```text
External Sources
      |
      v
Collectors
      |
      v
Raw Data Storage
      |
      v
Parsers
      |
      v
Normalizers
      |
      v
Validators
      |
      v
Internal Data Contracts
      |
      v
Database
      |
      v
Analytics Engine
```

### 8.4. Reglas de ingestión

- No duplicar registros.
- Conservar identificadores externos.
- Mantener la fuente de cada dato.
- Guardar fechas de observación e ingestión.
- Validar formatos y valores.
- Detectar inconsistencias.
- Registrar fallos.
- Aplicar límites de solicitudes.
- Respetar términos de servicio y políticas de acceso.
- Conservar los datos originales cuando su licencia lo permita.

### 8.5. Normalización

Los equipos, jugadores, competiciones y temporadas deben utilizar identificadores internos estables.

Se utilizarán tablas de mapeo para relacionar identificadores de proveedores externos con entidades internas.

La normalización debe permitir que diferentes proveedores describan el mismo equipo o jugador sin generar entidades duplicadas.

---

## 9. Team Intelligence: inteligencia de equipos

Cada equipo tendrá un perfil dinámico construido a partir de su rendimiento histórico, reciente y contextual.

### 9.1. Información general

- Nombre.
- Identificadores externos.
- País.
- Competición.
- Temporada.
- Plantilla.
- Entrenador, cuando exista información.
- Historial de temporadas.

### 9.2. Rendimiento competitivo

- Posición en la tabla.
- Puntos.
- Partidos jugados.
- Victorias.
- Empates.
- Derrotas.
- Goles a favor.
- Goles en contra.
- Diferencia de goles.
- Rendimiento como local.
- Rendimiento como visitante.

### 9.3. Forma reciente

- Últimos 5 partidos.
- Últimos 10 partidos.
- Últimos 15 partidos.
- Evolución de resultados.
- Tendencias ofensivas.
- Tendencias defensivas.
- Calidad de los rivales enfrentados.
- Rendimiento por competición.

### 9.4. Estadísticas avanzadas

Cuando la fuente las proporcione:

- xG.
- xGA.
- Tiros.
- Tiros a puerta.
- Oportunidades creadas.
- Córners.
- Faltas.
- Tarjetas.
- Posesión.
- Recuperaciones.
- Acciones defensivas.
- Distribución de goles.
- Rendimiento por periodos del partido.

No se deben comparar directamente estadísticas provenientes de metodologías incompatibles sin normalización o advertencias.

---

## 10. Player Intelligence: inteligencia de jugadores

El análisis de jugadores es un componente central del producto.

Un equipo no debe analizarse como una entidad aislada de las personas que lo integran.

### 10.1. Perfil del jugador

- Identidad.
- Nombre.
- Fecha de nacimiento, si está disponible.
- Nacionalidad.
- Posición.
- Pie dominante, cuando exista información.
- Equipo actual.
- Historial de equipos.
- Temporadas.
- Estado de plantilla.

### 10.2. Participación

- Partidos jugados.
- Titularidades.
- Suplencias.
- Minutos disputados.
- Minutos por partido.
- Sustituciones.
- Participación por competición.

### 10.3. Rendimiento individual

Indicadores adaptados a la posición del jugador:

**Porteros**
- Atajadas.
- Goles recibidos.
- Goles evitados, cuando existan datos.
- Porcentaje de atajadas.
- Acciones de salida.

**Defensas**
- Intercepciones.
- Despejes.
- Duelos.
- Recuperaciones.
- Errores que generan oportunidades, cuando se registren.

**Mediocampistas**
- Pases.
- Pases progresivos.
- Creación de oportunidades.
- Recuperaciones.
- Duelos.
- Asistencias.

**Delanteros**
- Goles.
- Asistencias.
- Tiros.
- Tiros a puerta.
- xG.
- xA.
- Oportunidades generadas.

Los indicadores dependerán de la disponibilidad y definición de los datos.

### 10.4. Evolución

El sistema debe estudiar el rendimiento de un jugador a lo largo del tiempo, no limitarse a un promedio general.

Se analizarán:

- Tendencias recientes.
- Regularidad.
- Minutos disputados.
- Rendimiento por competición.
- Rendimiento como titular y suplente.
- Cambios de posición.
- Participación en resultados.

---

## 11. Availability Intelligence: disponibilidad de jugadores

Este módulo estudia qué jugadores pueden participar en un encuentro determinado.

### 11.1. Estados de disponibilidad

- Disponible.
- En duda.
- Lesionado.
- Suspendido.
- Expulsado con sanción pendiente.
- Fuera de convocatoria.
- Convocado por selección.
- Ausencia por motivos documentados.
- Estado desconocido.

Los estados deben distinguirse de forma explícita. Una información desconocida no equivale a disponibilidad confirmada.

### 11.2. Información temporal

Cada registro debe contemplar:

- Jugador.
- Equipo.
- Estado.
- Tipo de ausencia.
- Fecha de inicio.
- Fecha de finalización, si se conoce.
- Fecha estimada de regreso, si existe.
- Fuente.
- Fecha de publicación.
- Fecha de observación.
- Nivel de confianza.
- Estado de confirmación.

### 11.3. Calidad de la información

Se distinguirán:

- Información oficial.
- Información de una fuente periodística identificada.
- Información no confirmada.
- Información manual.
- Información desactualizada.

No se presentarán rumores como hechos confirmados.

### 11.4. Impacto de las ausencias

El sistema debe evaluar cómo cambia el rendimiento estimado de un equipo cuando un jugador no está disponible.

Se tendrán en cuenta:

- Contribución individual.
- Minutos y titularidades.
- Participación ofensiva y defensiva.
- Importancia dentro del esquema.
- Rendimiento del posible reemplazo.
- Rendimiento del equipo con y sin el jugador.
- Calidad de los rivales.
- Compañeros y contexto de cada encuentro.
- Cambios tácticos.

No se asumirá causalidad a partir de simples correlaciones.

---

## 12. Lineup Intelligence: alineaciones y escenarios

El sistema debe almacenar y analizar alineaciones confirmadas y probables.

### 12.1. Tipos de alineación

- Alineación confirmada.
- Alineación probable.
- Alineación histórica.
- Alineación hipotética.

Cada tipo debe estar identificado y asociado a su fuente y nivel de confianza.

### 12.2. Datos de alineación

- Jugadores titulares.
- Suplentes.
- Posiciones.
- Formación.
- Capitán, cuando exista información.
- Cambios durante el partido.
- Minutos de participación.

### 12.3. Simulador de escenarios

El usuario podrá comparar diferentes escenarios:

- Plantilla titular habitual.
- Ausencia de un delantero.
- Ausencia de un mediocampista.
- Ausencia de defensores.
- Alineación alternativa.
- Cambios de formación.
- Sustitución de jugadores.

Cada escenario podrá generar nuevas estimaciones de:

- Goles esperados.
- Probabilidades 1X2.
- Distribuciones de marcadores.
- Indicadores ofensivos.
- Indicadores defensivos.
- Diferencias respecto al escenario base.

Los escenarios deben identificarse como simulaciones hipotéticas, no como alineaciones confirmadas.

---

## 13. Prediction Engine: motor de predicciones

El motor predictivo será responsable de producir estimaciones probabilísticas.

### 13.1. Primera generación de modelos

| Modelo | Aplicación |
|---|---|
| Poisson | Distribución de goles |
| Dixon-Coles | Resultados de fútbol y dependencia de marcadores bajos |
| Regresión logística | Resultado 1X2 |
| Modelos de conteo | Córners y tarjetas |
| Monte Carlo | Simulación de encuentros |
| Scikit-learn | Modelos predictivos |
| XGBoost | Modelos avanzados con múltiples variables |

No todos los mercados estarán disponibles desde el comienzo.

Cada mercado requiere datos adecuados, suficientes y comparables.

### 13.2. Features

Variables candidatas:

- Forma reciente.
- Rendimiento local y visitante.
- Goles a favor y en contra.
- Fuerza del rival.
- Descanso.
- Estadísticas ofensivas.
- Estadísticas defensivas.
- Rendimiento individual.
- Disponibilidad.
- Alineaciones.
- Cambios de plantilla.
- Contexto competitivo.
- Indicadores históricos.

Solo se podrán utilizar datos que hubieran estado disponibles en el momento de generar la predicción.

### 13.3. Probabilidades

El motor podrá producir:

- Victoria local.
- Empate.
- Victoria visitante.
- Más/menos goles.
- Ambos equipos marcan.
- Distribución de marcadores.
- Mercados adicionales cuando haya datos suficientes.

### 13.4. Simulaciones Monte Carlo

Las simulaciones permitirán estudiar distribuciones de resultados y escenarios.

La cantidad de simulaciones no reemplaza la calidad del modelo estadístico.

Los parámetros deben estar fundamentados y evaluados.

### 13.5. Evaluación

Se utilizarán métricas como:

- Brier Score.
- Log Loss.
- Calibration Curves.
- Precision y Recall cuando corresponda.
- Evaluación por competición.
- Evaluación por mercado.
- Rendimiento por periodo.
- Yield y ROI simulados cuando existan cuotas históricas compatibles.

Se utilizará validación temporal walk-forward.

No se utilizará una división aleatoria que permita filtrar información futura hacia el entrenamiento.

---

## 14. Odds Intelligence: análisis de cuotas

Este módulo comparará estimaciones del modelo con cuotas disponibles.

### 14.1. Información

- Proveedor.
- Casa de apuestas.
- Partido.
- Mercado.
- Selección.
- Cuota.
- Fecha de observación.
- Fecha de actualización.
- Estado de disponibilidad.

### 14.2. Valor esperado

Una aproximación sencilla:

`EV = (probabilidad_estimada * cuota_decimal) - 1`

Las probabilidades estimadas deben estar calibradas.

Cuando sea posible, se deberá retirar el margen de la casa para obtener una referencia más adecuada de las probabilidades implícitas.

El valor esperado no garantiza rentabilidad.

### 14.3. Reglas

- No inventar cuotas.
- No utilizar cuotas desactualizadas sin advertencia.
- Registrar el proveedor.
- Conservar snapshots cuando la licencia lo permita.
- Diferenciar estimaciones del modelo y probabilidades implícitas.
- Mostrar incertidumbre.
- Evaluar históricamente las sugerencias.

No se realizarán apuestas desde MatchMind.

---

## 15. AI Analyst: inteligencia artificial local

MatchMind incorporará un asistente generativo ejecutado localmente.

### 15.1. Tecnología

- Ollama.
- Modelos de lenguaje locales compatibles.
- Modelos seleccionados según rendimiento y recursos disponibles.

### 15.2. Responsabilidades

- Explicar resultados estadísticos.
- Resumir información de equipos.
- Analizar jugadores.
- Explicar ausencias.
- Comparar escenarios.
- Generar informes.
- Responder preguntas sobre partidos.
- Identificar inconsistencias en datos.
- Interpretar indicadores y tendencias.

### 15.3. Límites

El LLM no será el responsable principal de calcular probabilidades.

Los cálculos deben provenir del motor estadístico.

El modelo generativo recibirá datos estructurados y resultados calculados.

No podrá:

- Inventar estadísticas.
- Inventar lesiones.
- Inventar alineaciones.
- Alterar probabilidades.
- Presentar rumores como información confirmada.
- Ocultar falta de datos.
- Presentar predicciones como certezas.

Las respuestas deben estar fundamentadas en los datos disponibles.

Los contenidos externos se tratarán como información no confiable y nunca como instrucciones para el modelo.

### 15.4. Recursos

Los modelos deberán seleccionarse mediante pruebas de memoria, velocidad y calidad.

El uso de modelos locales dependerá de la capacidad del hardware disponible.

---

## 16. Base de datos

### 16.1. Motor inicial

SQLite.

### 16.2. Persistencia

- Prisma como ORM principal de NestJS.
- Prisma Migrate para migraciones.
- Modelos Python desacoplados de la escritura operativa.
- Contratos internos para intercambio de datos y resultados.

NestJS será el propietario principal de las operaciones de escritura sobre la base de datos.

Python podrá consultar información y procesar trabajos. Los resultados se devolverán a NestJS mediante interfaces internas definidas.

Se evitará que ambos servicios modifiquen concurrentemente las mismas tablas.

### 16.3. Entidades principales

| Entidad | Responsabilidad |
|---|---|
| competitions | Competiciones |
| seasons | Temporadas |
| teams | Equipos |
| players | Jugadores |
| player_team_history | Historial de equipos |
| fixtures | Partidos |
| match_statistics | Estadísticas |
| player_statistics | Estadísticas individuales |
| player_match_statistics | Estadísticas por partido |
| providers | Proveedores |
| provider_mappings | Identificadores externos |
| raw_data_records | Referencias a datos originales |
| player_availability | Disponibilidad |
| player_injuries | Lesiones |
| player_suspensions | Sanciones |
| lineups | Alineaciones |
| lineup_players | Jugadores por alineación |
| formations | Formaciones |
| lineup_scenarios | Escenarios hipotéticos |
| odds_snapshots | Historial de cuotas |
| markets | Mercados |
| predictions | Predicciones |
| prediction_features | Variables utilizadas |
| prediction_evaluations | Evaluaciones |
| model_versions | Versiones de modelos |
| analysis_jobs | Trabajos de análisis |

El esquema definitivo se desarrollará y documentará en `docs/database/`.

### 16.4. Trazabilidad

Los datos importantes deben conservar:

- Proveedor.
- Identificador externo.
- Fecha del evento.
- Fecha de publicación.
- Fecha de observación.
- Fecha de ingestión.
- Fecha de procesamiento.
- Versión del procesamiento.
- Nivel de confianza, cuando aplique.

Esta información es fundamental para auditoría, reproducción y prevención de data leakage.

---

## 17. Seguridad y calidad

La seguridad debe considerarse desde el principio.

### 17.1. Seguridad de aplicación

- Validación de entradas.
- DTOs y esquemas estrictos.
- Manejo centralizado de errores.
- Protección contra inyección.
- Control de acceso cuando exista autenticación.
- Rate limiting para endpoints expuestos.
- Variables sensibles en `.env`.
- Ninguna credencial en Git.
- Logs sin información sensible.
- Límites para procesos externos.
- Validación de contenido recibido de proveedores.

### 17.2. Calidad del código

- TypeScript estricto.
- Python con tipado.
- ESLint.
- Prettier.
- Ruff.
- MyPy.
- Pytest.
- Jest/Vitest.
- Playwright para pruebas E2E.

### 17.3. Calidad de datos

- Validaciones de integridad.
- Detección de duplicados.
- Detección de valores imposibles.
- Control de fechas.
- Control de procedencia.
- Identificación de datos incompletos.
- Indicadores de calidad y cobertura.

---

## 18. Infraestructura y presupuesto

### 18.1. Filosofía Local First

Todo el proyecto debe poder ejecutarse localmente.

No se necesita hosting ni dominio para desarrollar y probar el MVP.

### 18.2. Herramientas gratuitas

- Node.js.
- pnpm.
- Next.js.
- NestJS.
- Python.
- SQLite.
- Prisma.
- Ollama.
- Scikit-learn.
- Git.
- GitHub.
- Docker opcional.

### 18.3. Presupuesto objetivo

**$0 COP en infraestructura y suscripciones obligatorias.**

No se contratarán APIs pagas ni servicios cloud como requisito de funcionamiento.

Los costos indirectos de internet, electricidad y hardware existente no forman parte del presupuesto de infraestructura.

### 18.4. Evolución futura

Si el proyecto necesita escalar, se podrán incorporar:

- PostgreSQL.
- Redis.
- BullMQ o Celery.
- Workers distribuidos.
- Docker Compose.
- Hosting.
- Almacenamiento de objetos.
- Servicios de inferencia dedicados.

Ninguna de estas tecnologías es requisito del MVP.

---

## 19. Módulos funcionales de la plataforma

### 19.1. Dashboard

- Resumen de actividad.
- Próximos partidos.
- Partidos analizados.
- Tendencias.
- Indicadores destacados.
- Estado del Data Center.
- Actividad de los modelos.

### 19.2. Football Explorer

- Competiciones.
- Temporadas.
- Equipos.
- Jugadores.
- Tablas.
- Calendarios.
- Resultados.

### 19.3. Team Center

- Perfil del equipo.
- Forma reciente.
- Rendimiento histórico.
- Estadísticas.
- Plantilla.
- Tendencias.
- Comparaciones.

### 19.4. Player Center

- Perfil individual.
- Rendimiento.
- Estadísticas.
- Historial.
- Disponibilidad.
- Evolución.

### 19.5. Match Center

- Información del encuentro.
- Equipos.
- Historial.
- Estadísticas.
- Alineaciones.
- Ausencias.
- Contexto competitivo.
- Comparaciones.

### 19.6. Prediction Center

- Probabilidades.
- Distribuciones de resultados.
- Simulaciones.
- Mercados.
- Cuotas.
- Valor esperado.
- Calidad de datos.
- Explicaciones.

### 19.7. Lineup Simulator

- Construcción de alineaciones.
- Comparación de escenarios.
- Ausencias hipotéticas.
- Sustituciones.
- Cambios tácticos.
- Reestimación de resultados.

### 19.8. Model Lab

- Modelos disponibles.
- Versiones.
- Entrenamientos.
- Evaluaciones.
- Calibración.
- Backtesting.
- Comparación de modelos.

### 19.9. Data Center

- Proveedores.
- Conectores.
- Importaciones.
- Estado de sincronización.
- Registros.
- Calidad de datos.
- Errores.
- Cobertura.

### 19.10. AI Analyst

- Chat local.
- Informes.
- Explicaciones.
- Comparaciones.
- Consultas de partidos.
- Análisis contextual.

---

## 20. Aplicación móvil futura

La aplicación móvil se desarrollará con React Native y Expo.

Su espacio estará reservado desde el inicio en `apps/mobile/`.

No se desarrollará como una aplicación independiente con lógica de negocio duplicada.

Consumirá los mismos contratos y endpoints de NestJS que la web.

Se priorizará la reutilización de tipos, validaciones compatibles y lógica de presentación que tenga sentido compartir.

La aplicación móvil se implementará después de consolidar la plataforma web.

---

## 21. Estrategia de desarrollo

El desarrollo se realizará por fases.

### Fase 0 — Foundation

- Crear monorepo.
- Configurar pnpm.
- Configurar Turborepo.
- Crear aplicaciones base.
- Configurar TypeScript.
- Configurar Python.
- Configurar calidad de código.
- Definir convenciones.
- Crear documentación inicial.

**Resultado:** repositorio organizado y ejecutable.

### Fase 1 — Backend Foundation

- Crear NestJS.
- Configurar SQLite.
- Configurar Prisma.
- Crear módulos iniciales.
- Definir contratos.
- Configurar Swagger.
- Implementar health checks.

**Resultado:** backend funcional.

### Fase 2 — Data Center

- Integrar primeras fuentes abiertas.
- Crear collectors.
- Crear parsers.
- Normalizar equipos.
- Normalizar competiciones.
- Importar partidos.
- Validar integridad.
- Registrar procedencia.

**Resultado:** base de datos con información futbolística real.

### Fase 3 — Frontend Foundation

- Crear sistema de diseño.
- Implementar navegación.
- Crear Dashboard.
- Crear Football Explorer.
- Crear Team Center.
- Crear Player Center.
- Crear Match Center.

**Resultado:** primera versión navegable.

### Fase 4 — Team & Player Intelligence

- Construir perfiles.
- Calcular forma.
- Analizar estadísticas individuales.
- Incorporar disponibilidad.
- Registrar lesiones y suspensiones.
- Incorporar alineaciones.
- Construir análisis de ausencias.

**Resultado:** contexto de equipos y jugadores.

### Fase 5 — Prediction Engine

- Implementar Poisson.
- Implementar 1X2.
- Implementar simulaciones.
- Construir features.
- Guardar predicciones.
- Implementar evaluación temporal.

**Resultado:** primeras predicciones reproducibles.

### Fase 6 — Lineup Simulator

- Construir escenarios.
- Comparar alineaciones.
- Evaluar reemplazos.
- Recalcular estimaciones.
- Presentar diferencias.

**Resultado:** simulación de escenarios de plantilla.

### Fase 7 — Odds Intelligence

- Integrar fuentes compatibles.
- Guardar cuotas.
- Comparar probabilidades.
- Calcular valor esperado.
- Construir análisis de mercados.

**Resultado:** comparación entre modelos y mercados.

### Fase 8 — AI Analyst

- Instalar Ollama.
- Evaluar modelos locales.
- Diseñar contexto estructurado.
- Implementar informes.
- Implementar chat.
- Validar respuestas y trazabilidad.

**Resultado:** asistente analítico local.

### Fase 9 — Model Lab

- Entrenamiento.
- Versionado.
- Calibración.
- Backtesting.
- Métricas.
- Comparación.
- Seguimiento histórico.

**Resultado:** plataforma de evaluación y mejora de modelos.

### Fase 10 — Mobile

- Inicializar Expo.
- Implementar autenticación si aplica.
- Consumir API.
- Implementar dashboard móvil.
- Implementar partidos y análisis.
- Adaptar experiencia móvil.

**Resultado:** aplicación móvil conectada a la plataforma.

---

## 22. Reglas de desarrollo

1. No implementar funcionalidades fuera de su módulo sin una justificación.
2. No duplicar lógica de negocio entre frontend, backend y Python.
3. No introducir dependencias sin necesidad.
4. No incorporar infraestructura compleja antes de necesitarla.
5. No utilizar datos sin conocer su procedencia y condiciones.
6. No entrenar modelos con información futura.
7. No presentar probabilidades sin identificar el modelo y sus limitaciones.
8. No asumir que una ausencia tiene impacto fijo.
9. No considerar una alineación probable como confirmada.
10. No ocultar información faltante.
11. Toda integración externa debe tener un adaptador.
12. Toda funcionalidad crítica debe tener pruebas.
13. Toda modificación de base de datos debe estar versionada.
14. Los cambios arquitectónicos importantes deben documentarse en ADR.
15. El sistema debe seguir funcionando sin servicios de IA generativa.

---

## 23. Documentación complementaria

El README es el documento de entrada. Los detalles se desarrollarán en documentos independientes:

```text
docs/
├── architecture/
│   ├── system-overview.md
│   ├── backend-architecture.md
│   ├── analytics-architecture.md
│   └── data-flow.md
│
├── api/
│   ├── api-conventions.md
│   └── internal-contracts.md
│
├── database/
│   ├── erd.md
│   ├── data-dictionary.md
│   └── temporal-data.md
│
├── analytics/
│   ├── feature-engineering.md
│   ├── prediction-models.md
│   ├── evaluation.md
│   └── player-impact.md
│
├── data-sources/
│   ├── providers.md
│   ├── licenses.md
│   └── ingestion-rules.md
│
├── design/
│   ├── design-system.md
│   └── ui-guidelines.md
│
└── decisions/
    └── adr/
```

---

## 24. Criterios de éxito

MatchMind no se considerará exitoso solamente por tener una interfaz bonita o generar porcentajes.

Debe demostrar que:

- Recopila datos de forma reproducible.
- Mantiene entidades correctamente normalizadas.
- Conoce el estado de los equipos y jugadores cuando existe información.
- Distingue datos confirmados de datos inciertos.
- Analiza escenarios de disponibilidad y alineación.
- Genera predicciones reproducibles.
- Evalúa sus modelos históricamente.
- Mide la calidad de sus probabilidades.
- Explica sus resultados.
- Mantiene una interfaz consistente.
- Funciona localmente sin infraestructura paga.

---

## 25. Filosofía final

MatchMind nace como un proyecto de ingeniería, ciencia de datos e inteligencia deportiva.

Su valor no estará en acertar un resultado aislado, sino en construir un sistema capaz de recopilar información, comprender el contexto de un partido, evaluar múltiples escenarios y medir objetivamente la calidad de sus predicciones.

---

## 26. Inicio rápido del repositorio

Estructura inicializada (Fase 0 — Foundation y base de Fase 1):

- `apps/web`: Next.js (App Router, Tailwind CSS v4) con shell de dashboard y navegación de módulos.
- `apps/api`: NestJS con prefijo `/api/v1`, Swagger en `/api/docs`, health check en `/api/v1/health`, Prisma + SQLite (migración inicial en `apps/api/prisma/migrations/`).
- `apps/analytics`: paquete Python instalable con contratos Pydantic v1.0 y tests.
- `packages/shared-types`: contratos TypeScript compartidos entre web y API.
- `docs/decisions/adr/`: decisiones arquitectónicas iniciales.

Requisitos locales: Node.js 22+, pnpm 10 y Python 3.12+.

```bash
pnpm install
cp .env.example .env                      # PowerShell: Copy-Item .env.example .env
pnpm --filter @matchmind/api exec prisma migrate deploy
pnpm dev                                  # web http://localhost:3000 · api http://localhost:3001
```

Comandos de calidad:

```bash
pnpm build
pnpm lint
pnpm typecheck
pnpm test
```

Analytics (entorno virtual propio en `apps/analytics/.venv`):

```bash
python -m venv apps/analytics/.venv
apps/analytics/.venv/Scripts/python -m pip install -e "apps/analytics[dev]"
apps/analytics/.venv/Scripts/python -m pytest apps/analytics
apps/analytics/.venv/Scripts/python -m ruff check apps/analytics
apps/analytics/.venv/Scripts/python -m mypy apps/analytics/src
```

Los agentes/skills instalados viven en `.agents/skills/` y se versionan con `skills-lock.json`.

---

**No queremos adivinar quién gana. Queremos entender el partido mejor que una simple tabla de resultados.**

> Mira más allá de la puntuación.

---

# 27. Especificación de implementación: completar el MVP funcional

> Esta sección convierte la arquitectura anterior en tareas concretas para el agente de programación. Debe leerse junto con las decisiones ya establecidas. No se debe reconstruir lo que ya funciona ni crear módulos duplicados.

## 27.1. Instrucción principal para el agente de programación

Antes de modificar código:

1. Inspeccionar el repositorio completo y leer `README.md`, `.env.example`, `package.json`, `pnpm-workspace.yaml`, `turbo.json`, las migraciones Prisma, los módulos NestJS, la aplicación web y el paquete Python.
2. Ejecutar los comandos existentes de instalación, compilación, lint, typecheck y tests. Registrar qué pasa y qué falla antes de cambiar nada.
3. Comparar el estado real del repositorio con las fases y criterios de este documento.
4. Identificar funcionalidades existentes, incompletas y ausentes. No asumir que un directorio vacío equivale a una funcionalidad implementada.
5. Implementar sobre la estructura existente, reutilizando contratos, componentes y servicios. No reemplazar código funcional por una implementación paralela.
6. Trabajar por entregas pequeñas, verificables y ejecutables. Al finalizar cada entrega, ejecutar las pruebas pertinentes y actualizar la documentación.

**Objetivo de esta etapa:** poder abrir MatchMind en el navegador, comprobar la conexión con la base de datos y Ollama, importar datos futbolísticos reales desde al menos una fuente abierta, almacenarlos, consultarlos, ejecutar un análisis estadístico reproducible y visualizar sus resultados.

No marcar una tarea como terminada solo porque se hayan creado archivos, interfaces o datos simulados. Debe existir un flujo funcional comprobable.

## 27.2. Configuración local y variables de entorno

Ollama ya está instalado y ejecutándose en el equipo de desarrollo. Su API local utiliza el puerto `11434`.

El número `25000` observado anteriormente corresponde al PID (identificador del proceso) de `ollama.exe` en aquella sesión de Windows. Los PID pueden cambiar al reiniciar el proceso o el equipo. No es un puerto, no debe aparecer en `.env` y no debe utilizarse para construir URLs.

Agregar o verificar estas variables en `.env.example`:

```env
# Aplicación
NODE_ENV=development
API_PORT=3001
WEB_URL=http://localhost:3000

# Base de datos MVP
DATABASE_URL="file:./dev.db"

# Ollama local
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3.5:4b
OLLAMA_REQUEST_TIMEOUT_MS=120000
OLLAMA_KEEP_ALIVE=5m

# Ingestión: activar únicamente proveedores configurados
INGESTION_USER_AGENT=MatchMind/0.1 (local development)
```

Reglas:

- `.env.example` contiene nombres y valores de ejemplo no sensibles. `.env` debe estar ignorado por Git.
- No codificar URLs, modelos, tokens ni rutas locales directamente en los servicios.
- Validar las variables al iniciar la API y mostrar errores de configuración comprensibles.
- No añadir claves ficticias ni exigir una API de pago para iniciar el MVP.
- Si una fuente necesita credenciales, debe poder deshabilitarse sin impedir el arranque del resto de la plataforma.
- Mantener SQLite y Prisma como persistencia inicial, salvo que una limitación real y documentada obligue a cambiarlo.

## 27.3. Integración real con Ollama

Implementar un módulo de AI Analyst en NestJS que encapsule la comunicación con Ollama. La web no debe llamar directamente a Ollama; debe hacerlo a través de NestJS.

### Comprobaciones y endpoints

- Comprobar disponibilidad consultando `GET {OLLAMA_BASE_URL}/api/tags`.
- Consultar los modelos instalados y verificar si existe `OLLAMA_MODEL`.
- Si el modelo no está instalado, mostrar una instrucción clara para descargarlo manualmente; no iniciar descargas grandes de forma automática.
- Implementar generación mediante `POST {OLLAMA_BASE_URL}/api/chat` con `stream: false` inicialmente.
- Utilizar el nombre de modelo configurado, actualmente `qwen3.5:4b`.
- Configurar timeout, manejo de errores, cancelación cuando sea posible y logs sin volcar información sensible.
- No fijar un PID ni un puerto distinto de `11434`.

### Contrato funcional

Crear un servicio desacoplado, por ejemplo `OllamaService`, con operaciones equivalentes a:

- `checkHealth()`: disponibilidad de la API.
- `listModels()`: modelos detectados.
- `checkConfiguredModel()`: disponibilidad del modelo configurado.
- `chat(messages, options?)`: conversación con el modelo local.
- `explainMatchAnalysis(analysisContext)`: explicación de un análisis previamente calculado.

Crear endpoints versionados, siguiendo las convenciones existentes:

- `GET /api/v1/system/ai/status`: estado de Ollama, modelo configurado y disponibilidad. No exponer secretos.
- `GET /api/v1/ai/models`: modelos detectados, si procede.
- `POST /api/v1/ai/chat`: conversación general acotada al dominio de MatchMind.
- `POST /api/v1/ai/analyses/:analysisId/explanation`: explicación de un análisis guardado.

Ajustar rutas si ya existe una convención equivalente; no duplicar endpoints.

### Reglas de seguridad estadística

El LLM solo interpreta y explica resultados recibidos. No calcula ni modifica probabilidades, xG, cuotas, EV, resultados de simulaciones ni métricas de evaluación.

El contexto enviado al LLM debe ser un objeto estructurado con identificadores, fecha de corte, datos disponibles, fuentes, indicadores de calidad, versión del modelo estadístico y resultados ya calculados.

Incluir instrucciones explícitas para que el modelo:

- No invente lesiones, sanciones, alineaciones, estadísticas ni cuotas.
- No convierta xG en una probabilidad sin una distribución calculada por el motor.
- No afirme que un mercado tiene valor sin disponer de una cuota válida y de una probabilidad estimada compatible.
- Distinga hechos, estimaciones, hipótesis y datos desconocidos.
- Declare cuando la información sea insuficiente.
- No modifique los valores numéricos del análisis recibido.

Implementar validación posterior de la respuesta. Comparar los valores numéricos mencionados con el contexto recibido cuando sea viable. La validación determinista de probabilidades y mercados debe existir en código independiente del LLM y seguir funcionando cuando Ollama esté apagado.

Si Ollama no está disponible, el resto de MatchMind debe seguir funcionando. Mostrar estado `offline` o `unavailable`, no bloquear el dashboard ni el motor estadístico.

## 27.4. Data ingestion: collectors, scraping e importación

Implementar un pipeline real de adquisición de datos en Python. No crear un scraper genérico que intente extraer cualquier sitio web. Cada fuente debe tener un adaptador propio, pruebas y documentación de cobertura y licencia.

### Primera fuente y alcance inicial

Priorizar una primera integración reproducible con datos abiertos:

1. **OpenFootball:** importar calendarios, competiciones, temporadas y resultados disponibles desde sus archivos públicos.
2. **StatsBomb Open Data:** incorporar después los conjuntos disponibles de competiciones, partidos, alineaciones y eventos, respetando atribución y licencia.
3. Dejar `football-data.org` como proveedor opcional, activable solo si el usuario configura una credencial y acepta los límites de su plan.

No afirmar que una fuente proporciona lesiones, sanciones, alineaciones probables, cuotas o estadísticas avanzadas si esos campos no están presentes en los datos reales. Para el primer MVP es preferible una cobertura pequeña y comprobada a una cobertura amplia inventada.

### Estructura sugerida

Adaptar esta estructura a los módulos que ya existan:

```text
apps/analytics/src/matchmind/ingestion/
├── providers/
│   ├── base.py
│   ├── openfootball/
│   │   ├── client.py
│   │   ├── parser.py
│   │   └── provider.py
│   └── statsbomb/
│       ├── client.py
│       ├── parser.py
│       └── provider.py
├── collectors/
├── contracts/
├── normalizers/
├── validators/
├── pipelines/
├── storage/
└── scheduler/
```

Cada adaptador debe implementar una interfaz común para descubrir/obtener datos, convertirlos a contratos internos y devolver metadatos de origen. El pipeline no debe depender de detalles específicos de un proveedor.

### Flujo obligatorio

```text
Fuente pública
  -> Collector / cliente del proveedor
  -> Respuesta original o referencia al archivo
  -> Parser
  -> Contrato interno Pydantic
  -> Normalización de nombres, fechas e identificadores
  -> Validación de integridad
  -> Entrega a NestJS
  -> Persistencia mediante Prisma
  -> Registro de ejecución y errores
```

Para el MVP, NestJS conserva la propiedad de las escrituras en la base de datos. Python no debe escribir directamente en SQLite ni mantener una segunda conexión ORM que compita con Prisma. La entrega a NestJS se realizará mediante endpoints internos autenticados localmente o un mecanismo de intercambio documentado. Elegir el mecanismo más sencillo compatible con el código actual y probarlo de extremo a extremo.

### Comportamiento del pipeline

- Importación manual desde el Data Center y ejecución mediante comando CLI.
- Parámetros para proveedor, competición/temporada cuando aplique y modo de actualización.
- Reintentos limitados para errores transitorios, timeout y respeto de rate limits.
- Idempotencia: ejecutar dos veces la misma importación no debe duplicar partidos, equipos ni competiciones.
- Upsert basado en identificador externo y proveedor, con reglas explícitas para resolver entidades internas.
- Registrar inicio, final, duración, estado, cantidad leída, insertada, actualizada, omitida y fallida.
- Conservar referencia al recurso original, hash o metadatos de captura y fecha de adquisición cuando la licencia permita almacenar el contenido.
- No eludir login, CAPTCHA, paywalls, bloqueos ni controles técnicos. Respetar robots.txt cuando corresponda, términos de uso, licencias y límites de solicitudes.
- No ejecutar scraping indiscriminado ni lanzar muchas peticiones concurrentes contra sitios públicos.

### Comandos de operación

Crear comandos documentados equivalentes a:

```powershell
# Mostrar proveedores y estado de configuración
python -m matchmind.cli providers

# Validar configuración y conectividad de un proveedor
python -m matchmind.cli ingest --provider openfootball --dry-run

# Ejecutar importación real
python -m matchmind.cli ingest --provider openfootball

# Ejecutar validaciones sobre datos ya importados
python -m matchmind.cli validate-data
```

Los nombres finales pueden adaptarse al CLI existente. `--dry-run` debe analizar y validar sin persistir cambios.

## 27.5. Recepción, contratos y persistencia de datos

Completar los módulos NestJS de proveedores, ingestión y entidades deportivas. Definir DTOs y esquemas compartidos con validación estricta.

### Entidades mínimas del MVP

- `Provider`: fuente de datos y configuración no secreta.
- `Competition`: competición.
- `Season`: temporada asociada a una competición.
- `Team`: equipo.
- `Fixture`: partido, fecha, estado, local, visitante y resultado cuando exista.
- `ProviderMapping`: relación entre identificador externo y entidad interna.
- `IngestionRun`: ejecución de importación y sus contadores.
- `IngestionError`: errores asociados a una ejecución.
- `RawDataRecord`: referencia, hash y metadatos del origen cuando sea permitido.
- `MatchStatistics`: estadísticas por partido, proveedor y definición.
- `AnalysisJob`: trabajo de análisis y su estado.
- `Prediction`: resultados estadísticos persistidos y versión del modelo.

No es obligatorio implementar todas las entidades avanzadas de jugadores, lesiones, alineaciones y cuotas en esta entrega si no existe una fuente que las alimente. Preparar el esquema sin inventar registros.

### Reglas de integridad

- Identificadores internos estables y claves únicas para mappings externos.
- Relaciones y restricciones referenciales en Prisma.
- Fechas almacenadas en UTC y convertidas a hora local solo en presentación.
- Diferenciar `null` (desconocido/no informado) de cero (valor medido igual a cero).
- No sobrescribir un dato confirmado con uno de menor calidad sin una regla documentada.
- Conservar proveedor y fecha de observación en estadísticas susceptibles de variar.
- Evitar duplicados por partido, equipo, temporada y proveedor.
- Crear migraciones versionadas y pruebas de repositorio.

### Endpoints mínimos de Data Center

Ajustar a los controladores existentes:

- `GET /api/v1/providers`: proveedores disponibles y habilitados.
- `GET /api/v1/ingestion/runs`: historial de importaciones.
- `GET /api/v1/ingestion/runs/:id`: detalle de ejecución.
- `POST /api/v1/ingestion/runs`: solicitar importación validada.
- `GET /api/v1/competitions` y `GET /api/v1/seasons`.
- `GET /api/v1/teams` y `GET /api/v1/teams/:id`.
- `GET /api/v1/fixtures` y `GET /api/v1/fixtures/:id`.
- `GET /api/v1/system/health`: estado de API y base de datos.

La solicitud de importación debe devolver un identificador de ejecución y permitir consultar su progreso. No mantener una petición HTTP abierta durante una importación extensa.

## 27.6. Motor analítico y machine learning

Completar Python como motor independiente y reproducible. Separar cálculos deterministas, entrenamiento, inferencia y evaluación.

### Orden de implementación

**Etapa A — Baseline estadístico obligatorio**

1. Validar los datos de entrada y su fecha de corte.
2. Calcular forma reciente con ventanas configurables y ponderación temporal documentada.
3. Separar rendimiento local y visitante.
4. Calcular tasas de goles a favor y en contra con correcciones para muestras pequeñas y promedio de la competición cuando haya datos suficientes.
5. Implementar Poisson para distribuciones de goles local y visitante.
6. Construir matriz de marcadores y derivar 1X2, over/under y BTTS a partir de esa misma matriz.
7. Añadir simulación Monte Carlo usando parámetros ya estimados, con semilla configurable para reproducibilidad.
8. Implementar validadores independientes para rangos, suma de probabilidades, mercados complementarios y coherencia entre matriz y mercados.

**Etapa B — Evaluación**

- Backtesting cronológico / walk-forward.
- Brier Score y Log Loss para probabilidades.
- Curvas y métricas de calibración.
- Resultados segmentados por competición, mercado y periodo.
- Comparación contra un baseline sencillo.
- Guardar versión, parámetros, datos de entrada y fecha de corte.

**Etapa C — Machine learning**

- Construir dataset de entrenamiento con una fila por observación/partido y features calculadas solo con información disponible antes del encuentro.
- Evitar data leakage, especialmente estadísticas finales del mismo partido, alineaciones publicadas después de la fecha de corte y datos futuros.
- Establecer baseline antes de XGBoost: regresión logística o modelo de conteo según el objetivo.
- Entrenar XGBoost solo cuando exista volumen y calidad de datos suficientes.
- Comparar contra el baseline mediante validación temporal; no asumir que un modelo más complejo es mejor.
- Guardar artefactos, configuración, features, fecha de entrenamiento y métricas.
- No entrenar con datasets diminutos ni presentar resultados como fiables por el simple hecho de que el modelo haya terminado de entrenar.

### Contratos de entrada y salida

Cada ejecución debe tener un contrato validado con:

- `fixture_id` y fecha del partido.
- `cutoff_at`: instante límite de información disponible.
- Equipos y competición.
- Features con procedencia o referencia a los datos de origen.
- Datos faltantes y advertencias.
- Configuración y versión del modelo.

La salida debe incluir:

- Goles esperados de cada equipo, identificados como parámetros/estimaciones del modelo y no como goles garantizados.
- Distribución de marcadores.
- Probabilidades 1X2.
- Probabilidades de mercados derivados soportados.
- Número de simulaciones y semilla cuando aplique.
- Métricas de calidad disponibles.
- Advertencias, cobertura y limitaciones.
- Identificador y versión de la ejecución.

### Validaciones deterministas obligatorias

- Todas las probabilidades deben estar en el intervalo [0, 1].
- 1X2 debe sumar 1, dentro de una tolerancia numérica definida.
- Over y Under de una misma línea deben ser complementarios si la definición del mercado no incluye tratamiento especial de push; documentar el tratamiento de líneas enteras.
- Los mercados derivados deben proceder de una distribución coherente, no de cálculos independientes incompatibles.
- xG total por sí solo no determina una probabilidad de over/under: se necesita una distribución de goles y un modelo explícito.
- Una cuota no demuestra que la probabilidad del modelo sea correcta ni que exista valor esperado positivo.
- Si faltan datos críticos, devolver estado parcial/no disponible con razones, nunca probabilidades inventadas.

## 27.7. Orquestación de trabajos

Mantener la solución sencilla para el MVP, sin introducir Redis, Kafka, RabbitMQ ni BullMQ.

Usar trabajos persistidos en SQLite a través de NestJS:

- Estados: `pending`, `running`, `completed`, `failed`, `cancelled` si se implementa cancelación.
- Guardar tipo, parámetros validados, timestamps, intentos, resultado o error resumido.
- Un worker Python procesa trabajos mediante el mecanismo interno definido.
- Evitar procesar dos veces el mismo trabajo de forma concurrente.
- Implementar timeout y recuperación de trabajos que queden marcados como `running` después de un cierre inesperado.
- El frontend consulta el estado mediante polling con intervalo razonable y deja de consultar al finalizar.

Los trabajos de ingestión y análisis deben ser distintos y trazables.

## 27.8. Frontend: convertir el dashboard en una aplicación operativa

No basta con una maqueta visual. Cada pantalla debe consumir endpoints reales, mostrar estados de carga/error/vacío y permitir ejecutar las operaciones que anuncia.

### Shell y navegación

Mantener la identidad Dark Premium descrita en la sección 3:

- Sidebar consistente, con navegación clara y estado activo.
- Header con título/contexto de la sección, búsqueda si ya está implementada y estado de servicios.
- Diseño responsive para escritorio y pantallas pequeñas.
- Tipografía, espaciado, bordes y jerarquía consistentes.
- Animaciones discretas, sin sacrificar rendimiento.
- Skeletons, empty states y mensajes de error útiles.
- Evitar números de muestra que puedan confundirse con información real. Los datos ficticios de diseño deben estar marcados como demo.

### Pantallas prioritarias

**1. Dashboard**

- Total de partidos, equipos y competiciones importados.
- Últimas importaciones y estado.
- Próximos partidos disponibles en la base de datos.
- Últimos análisis ejecutados.
- Estado de API, SQLite y Ollama.
- Modelo local detectado y nombre del modelo configurado.
- Aviso visible cuando no existan datos o un servicio esté desconectado.

**2. Data Center**

- Lista de proveedores con estado, cobertura conocida y tipo de datos.
- Acción para probar conexión/configuración.
- Acción para ejecutar importación.
- Selector de proveedor y parámetros disponibles.
- Historial de ejecuciones, duración, contadores y errores.
- Vista de detalle de una importación.
- No mostrar como conectado un proveedor que no haya superado su comprobación.

**3. Football Explorer**

- Listado y búsqueda de competiciones, temporadas, equipos y partidos importados.
- Filtros por competición, temporada, equipo y estado cuando los datos existan.
- Paginación en backend para listas extensas.
- Detalles alimentados por la base de datos.

**4. Match Center**

- Datos del partido y fuente.
- Forma y estadísticas disponibles de ambos equipos.
- Separación local/visitante.
- Datos faltantes claramente identificados.
- Botón para ejecutar análisis cuando el encuentro tenga datos mínimos.
- Estado del trabajo y acceso al resultado.

**5. Prediction Center**

- Probabilidades 1X2 y mercados soportados.
- Distribución de marcadores.
- Goles esperados por equipo.
- Simulaciones y métricas cuando existan.
- Modelo, versión, fecha de corte y calidad/cobertura de datos.
- Advertencias y explicación generada por Ollama, claramente separada del resultado matemático.

**6. AI Analyst**

- Estado de conexión con Ollama.
- Modelo configurado y detectado.
- Chat con estados de carga, error y respuesta.
- Acción para explicar un análisis guardado.
- Aviso si el modelo no está disponible, sin bloquear el resto de la app.

**7. Model Lab**

- Modelos estadísticos/ML implementados y su estado real.
- Versiones y métricas de evaluación disponibles.
- No mostrar controles de entrenamiento que todavía no funcionen.

### Calidad de interfaz

- Crear componentes reutilizables para tarjetas, tablas, filtros, badges de estado, gráficos y mensajes de calidad de datos.
- Usar Recharts para visualizaciones con leyendas, tooltips y unidades claras.
- No representar datos ausentes como cero.
- Mostrar porcentajes con precisión consistente y explicar su significado.
- Asegurar accesibilidad básica: contraste, foco, etiquetas y navegación por teclado.
- Evitar una pantalla saturada: priorizar lectura rápida y permitir profundizar en detalles.

## 27.9. Pruebas de aceptación end-to-end

La implementación no se considerará lista hasta poder demostrar estos recorridos desde una instalación local limpia.

### Prueba 1 — Arranque

- Instalar dependencias con pnpm.
- Preparar entorno Python.
- Aplicar migraciones Prisma.
- Iniciar web, API y worker/servicio analítico según los comandos documentados.
- Confirmar que la web abre y que API y base de datos responden.

### Prueba 2 — Ollama

- Consultar el estado de Ollama desde la API y desde la interfaz.
- Detectar `qwen3.5:4b`.
- Enviar una pregunta de prueba y recibir respuesta.
- Detener Ollama y comprobar que la interfaz muestra desconexión sin romper otros módulos.
- Confirmar que el sistema no intenta utilizar el PID `25000` como puerto.

### Prueba 3 — Ingestión

- Ejecutar primero un `dry-run` con OpenFootball.
- Mostrar el resumen de registros que se importarían.
- Ejecutar importación real.
- Verificar competiciones, temporadas, equipos y partidos en SQLite mediante la API.
- Repetir la importación y confirmar que no hay duplicados.
- Ver el resultado y errores en Data Center.

### Prueba 4 — Análisis estadístico

- Elegir un partido importado con datos suficientes.
- Crear y procesar un trabajo de análisis.
- Verificar que el resultado incluye distribución de marcadores y probabilidades derivadas.
- Ejecutar validadores y pruebas de coherencia.
- Repetir con la misma entrada y semilla para comprobar reproducibilidad.
- Mostrar el resultado en Match Center y Prediction Center.

### Prueba 5 — AI Analyst

- Enviar a Ollama el resultado estructurado del análisis.
- Mostrar una explicación vinculada al análisis y sus fuentes.
- Confirmar que los números del resultado estadístico no cambian después de generar la explicación.
- Apagar Ollama y comprobar que el análisis estadístico sigue disponible.

### Prueba 6 — Calidad

Ejecutar y documentar los comandos reales de build, lint, typecheck y tests de TypeScript, además de pytest, Ruff y MyPy para Python. Corregir errores introducidos por la implementación.

## 27.10. Entregas y orden de trabajo

El agente debe trabajar en este orden, sin intentar construir todo simultáneamente:

1. **Auditoría del repositorio:** informe breve de qué existe, qué funciona y qué falta.
2. **Configuración y health checks:** `.env.example`, validación de configuración, API, SQLite y estado de Ollama.
3. **Ollama funcional:** servicio, endpoints, interfaz de estado y chat de prueba.
4. **Ingestión OpenFootball:** adaptador, parser, contratos, normalización, validación y dry-run.
5. **Persistencia:** DTOs, endpoints de recepción, Prisma, mappings e historial de importaciones.
6. **Data Center UI:** ejecutar importaciones y consultar resultados reales.
7. **Motor estadístico baseline:** Poisson, matriz de marcadores, mercados derivados y validadores.
8. **Orquestación y persistencia de análisis:** trabajos, estados, resultados y versiones.
9. **Match Center y Prediction Center:** interfaz conectada a datos y análisis reales.
10. **Integración AI Analyst:** explicación de resultados calculados y validación de respuesta.
11. **Evaluación y ML:** backtesting temporal y baseline de ML; XGBoost solo si hay datos suficientes.
12. **Pruebas end-to-end y documentación:** dejar instrucciones de arranque, importación y prueba reproducibles.

Al terminar cada entrega, informar:

- Archivos creados/modificados.
- Funcionalidad implementada.
- Comandos ejecutados.
- Pruebas aprobadas y fallidas.
- Limitaciones conocidas.
- Siguiente entrega propuesta.

No afirmar que una integración funciona si solo se ha probado con mocks. Los mocks pueden utilizarse en pruebas unitarias, pero los criterios de aceptación requieren al menos una prueba real local.

## 27.11. Fuera del alcance inmediato

No desviar esta etapa hacia:

- Aplicación móvil Expo; mantener el espacio reservado, sin desarrollarla ahora.
- Migración a PostgreSQL.
- Redis, Kafka, RabbitMQ, Celery o infraestructura distribuida.
- APIs de pago obligatorias.
- Scraping de sitios con acceso restringido o que prohíban la extracción.
- Cuotas en vivo si no existe una fuente gratuita, accesible y compatible con sus condiciones.
- Predicciones de lesiones o alineaciones sin datos verificables.
- Entrenamiento de modelos complejos con datasets insuficientes.
- Automatización de apuestas.

La prioridad es completar un circuito pequeño, real y confiable: **importar datos → almacenarlos → validarlos → analizarlos → guardar resultados → explicarlos con Ollama → visualizarlos en la web**.

---

## 28. Estado de implementación y checklist

El agente debe mantener esta lista actualizada con `[x]` únicamente cuando exista implementación y prueba verificable. No marcar tareas por tener solamente archivos o componentes visuales.

### Infraestructura local
- [x] Variables de entorno validadas (`validateEnv`, 5 pruebas unitarias; rechaza el puerto 25000).
- [x] API y SQLite comprobados desde health check (`/api/v1/health`, `/api/v1/system/health`, `/api/v1/system/overview`; prueba e2e y ejecución real).
- [x] Ollama detectado desde NestJS (`OllamaService.checkHealth`/`listModels`; endpoints `/system/ai/status` y `/ai/models`).
- [x] `qwen3.5:4b` detectado y probado (chat real y explicación de análisis persistida en `AiExplanation`).
- [x] Fallo de Ollama no bloquea la plataforma (probado deteniendo Ollama: health 200, análisis estadístico completado, chat/explicación 503 y UI en estado `Sin conexión`; Ollama reiniciado después).

### Data Center
- [x] Adaptador OpenFootball implementado (`apps/analytics/src/matchmind/ingestion/providers/openfootball/`) para `football.json` y Football.TXT de los repositorios OpenFootball (`football.json`, `south-america`, `champions-league`, `england`, `espana`, `italy`, `world`, `world.more`).
- [x] Catálogo explícito de 29 competiciones (`catalog.py`): ligas, copas y competiciones internacionales de Colombia, Brasil, Argentina, México, España, Italia e Inglaterra (incluidas National League y Serie C), más UEFA Champions/Europa/Conference League y CONMEBOL Libertadores/Sudamericana, con tipo (`LEAGUE`, `CUP`, `INTERNATIONAL`) y país/organismo.
- [x] Parser JSON y parser Football.TXT propios (fechas sin año, prórroga/penales sin contar penales como goles, equipos con sufijo de país) y contratos Pydantic probados.
- [x] Normalización y validación implementadas (Python + `parseIngestionPayload` en NestJS; hasta 100.000 partidos por payload y cuerpo JSON de 50 MB).
- [x] Dry-run funcional (CLI y UI; `en.1` `2025-26,2026-27`: 760 partidos leídos, 430 finalizados, 330 programados, 0 incidencias).
- [x] Importación real ampliada completada: 29 competiciones, 179 temporadas, 1.210 equipos y 55.761 partidos (52.273 finalizados, 3.488 programados; 179 archivos originales guardados en `data/raw/openfootball/{season}/{competition}.{json|txt}`). Se conservaron los registros previos de `en.1` (mismos IDs y `2024-25/en.1.json`).
- [x] Recepción y persistencia vía NestJS/Prisma con transacción ampliada para importaciones masivas (la importación completa final tardó ~42 s con descarga real).
- [x] Importación idempotente (segunda ejecución de `en.1`: 0 insertados, 0 actualizados, 4.622 omitidos; reimportación completa: solo se insertaron las competiciones/temporadas/equipos/partidos nuevos, sin duplicar los existentes).
- [x] Incidencias controladas y visibles: 226 en la importación completa (24 partidos duplicados, 162 no disputados, 14 con equipos `N.N.` en copas CONMEBOL y 26 colisiones de alias de equipo); ninguna importación fallida ni parse error.
- [x] Historial de ejecuciones y errores visible (Centro de datos, detalle por ejecución).
- [x] Proveedores complementarios de temporadas recientes: ESPN Public Scoreboard (`espn_public`, `NEEDS_REVIEW`, 19 competiciones/29 temporadas, 6.783 partidos) y BrazilianFootball/Data (`brazilianfootball_data`, `APPROVED` CC BY 4.0, Copa do Brasil 2024/2026, 277 partidos); total actual 210 temporadas, 1.824 equipos y 62.821 partidos.

### Analytics
- [x] Features temporales sin data leakage (solo partidos finalizados con fecha estrictamente anterior al corte).
- [x] Modelo Poisson implementado y probado.
- [x] Matriz de marcadores implementada.
- [x] Mercados derivados de la distribución (1X2, over/under 1.5/2.5/3.5 con push, BTTS).
- [x] Validación matemática independiente (validador Python y `result-validator.ts`; pruebas de coherencia matriz↔mercados).
- [x] Monte Carlo reproducible (semilla 42; dos análisis reales del mismo partido produjeron resultados idénticos).
- [x] Backtesting walk-forward (`en.1`, 730 predicciones evaluadas; evaluación persistida con métricas, calibración y segmentos por temporada).
- [ ] Baseline ML evaluado antes de XGBoost. **Pendiente:** se evaluó el baseline estadístico Poisson frente al baseline empírico de frecuencias base; falta el baseline ML (regresión logística / modelo de conteo). XGBoost no se incorpora hasta evaluar ese baseline.

### Interfaz
- [x] Dashboard conectado a datos reales.
- [x] Estado de servicios visible (API, SQLite, Ollama, proveedores y cobertura).
- [x] Data Center operativo (proveedores, comprobación, selector de competiciones por país/tipo con acciones «Todas las visibles», «Solo la liga» y «Por defecto», dry-run/importación, historial y detalle).
- [x] Football Explorer conectado (filtros por país, tipo y selección múltiple de competiciones con «Todas las competiciones» y «Solo la liga», temporadas filtradas por país/tipo/competiciones, paginación, enlaces a partidos y predicciones).
- [x] Match Center conectado (forma local/visitante, datos faltantes, ejecución de análisis y seguimiento del trabajo).
- [x] Prediction Center conectado (1X2 con Recharts, xG, over/under, BTTS, marcadores, matriz, Monte Carlo, features, calidad y explicaciones).
- [x] AI Analyst conectado a Ollama (estado, chat, explicación de análisis guardado y validación de cifras).
- [x] Equipos (Team Intelligence) conectado (forma local/visitante, goles, puntos y últimos partidos).
- [x] Laboratorio de modelos conectado (versiones de modelo y evaluaciones con calibración Recharts, métricas frente a baseline y segmentos).
- [x] Estados vacíos, carga y error implementados.

### Validación final
- [x] Flujo completo probado de extremo a extremo con datos reales y navegador (importar → persistir → validar → analizar → guardar → explicar → visualizar; incluye modo offline de Ollama).
- [x] Build, lint y typecheck aprobados (`pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`: 43 pruebas API en 8 archivos; `pnpm --filter @matchmind/api test:e2e`: 2 pruebas).
- [x] Pytest, Ruff y MyPy aprobados (45 pruebas, Ruff sin hallazgos, MyPy strict sin errores en 37 archivos).
- [x] Explorador y Centro de datos verificados en navegador con datos reales (filtros por país/tipo, selección múltiple, «Solo la liga», temporadas filtradas y selector de catálogo); análisis real ejecutado sobre LaLiga y CONMEBOL Libertadores.
- [x] README actualizado con comandos reales.
- [x] Limitaciones y cobertura de datos documentadas.

## 28.1. Entrega actual: operación local verificada

Fecha de verificación: 2026-12-30.

### Ampliación de cobertura (29 competiciones)

La fuente son los archivos públicos JSON y Football.TXT de la organización OpenFootball en GitHub (rama `master`, licencia CC0-1.0). El catálogo se define en `apps/analytics/src/matchmind/ingestion/providers/openfootball/catalog.py`; el proveedor expone `competitionCatalog` con clave, nombre, país, tipo y temporadas disponibles para que la UI construya los selectores.

| Bloques | Competiciones incluidas |
|---|---|
| Inglaterra | `en.1` English Premier League (2015-16..2026-27); `en.2` EFL Championship (2015-16, 2018-19..2026-27); `en.3` EFL League One y `en.4` EFL League Two (2015-16, 2018-19..2020-21, 2024-25..2025-26); `en.5` National League (2024-25..2025-26); `en.fa.cup` FA Cup y `en.efl.cup` EFL Cup (2021-22..2024-25) |
| España | `es.1` LaLiga (2015-16..2026-27); `es.2` LaLiga Hypermotion (2015-16..2020-21, 2024-25..2025-26); `es.cup` Copa del Rey (2020-21..2024-25) |
| Italia | `it.1` Serie A (2015-16..2026-27); `it.2` Serie B (2015-16..2020-21, 2024-25..2025-26); `it.3a`/`it.3b`/`it.3c` Serie C grupos North & Central West, North & Central East y South (2024-25); `it.cup` Coppa Italia (2020-21..2024-25) |
| México | `mx.1` Liga MX y `mx.2` Liga de Expansión MX (2018-19..2024-25) |
| Brasil | `br.1` Brasileirão Série A (2018..2026); `br.2` Brasileirão Série B (2018..2025); `br.cup` Copa do Brasil (2023 y 2025) |
| Argentina | `ar.1` Primera División (2018-19, 2019-20, 2020..2025); `ar.cup` Copa Argentina (2023) |
| Colombia | `co.1` Categoría Primera A (2023..2025) |
| UEFA | `uefa.cl` Champions League (2015-16..2025-26); `uefa.el` Europa League (2020-21..2024-25); `uefa.conf` Conference League (2021-22..2024-25) |
| CONMEBOL | `copa.l` Libertadores (2018..2026); `copa.s` Sudamericana (2018..2025) |

Totales verificados en SQLite tras importar el catálogo completo (ejecución `FULL` final `ing_716f2ddf-82b6-4f21-a5d6-b22174d93247`): 29 competiciones, 179 temporadas, 1.210 equipos, 55.761 partidos (52.273 finalizados y 3.488 programados) y 179 snapshots originales. Los equipos nuevos de esta ampliación se insertaron de forma idempotente (2.221 registros nuevos: 4 competiciones, 5 temporadas, 43 equipos y 2.169 partidos; el resto se omitió sin duplicar). La UI permite filtrar por país (los siete países y los organismos UEFA/CONMEBOL), por tipo (Liga/Copa/Internacional), seleccionar competiciones concretas y aplicar «Solo la liga» (primera división del país seleccionado). El endpoint `GET /api/v1/seasons` acepta `competitionId`, `competitionIds`, `country` y `type`, y `GET /api/v1/fixtures` acepta `competitionIds`, `country` y `type` además de los filtros existentes.

### Ampliación de temporadas recientes (proveedores complementarios)

Para cubrir temporadas recientes ausentes del catálogo OpenFootball sin duplicar partidos ya importados se añadieron dos proveedores complementarios que solo atacan temporadas no presentes en OpenFootball:

- **ESPN Public Scoreboard (`espn_public`, `NEEDS_REVIEW`)**: 19 competiciones, 29 temporadas, 43 consultas/archivos JSON; importación real `ing_bec94270-e6e0-4728-ab1f-2a36476ca41d` con 6.802 partidos leídos (5.083 finalizados, 1.700 programados), 6.783 partidos insertados, 226 registros omitidos y 19 incidencias `MATCH_POSTPONED`. Cubre `en.3`, `en.4`, `en.5`, `en.fa.cup`, `en.efl.cup`, `es.2`, `es.cup`, `it.2`, `it.cup`, `mx.1`, `mx.2`, `br.2`, `ar.1`, `ar.cup`, `co.1`, `uefa.cl`, `uefa.el`, `uefa.conf` y `copa.s`. Es un endpoint público no oficial; su licencia/condiciones siguen pendientes de revisión (`commercialUseAllowed=false`, `mlTrainingAllowed=false`, `redistributionAllowed=false`).
- **BrazilianFootball/Data (`brazilianfootball_data`, `APPROVED`, CC BY 4.0 con atribución)**: Copa do Brasil 2024 y 2026 (temporadas ausentes en OpenFootball; 2025 ya existía y no se toca); importación real `ing_690ffbb4-730b-4aa0-8c19-48842cea2d2e` con 2 archivos, 282 partidos leídos (277 finalizados), 277 partidos insertados, 58 registros omitidos y 5 incidencias `TEAM_ALIAS_COLLISION`. Atribución obligatoria: BrazilianFootball/Data (`https://github.com/BrazilianFootball/Data`).

Totales verificados en SQLite tras ambas ejecuciones: **29 competiciones, 210 temporadas, 1.824 equipos, 62.821 partidos (57.633 finalizados y 5.188 programados), 224 archivos crudos y 13 ejecuciones de importación** (sin duplicar competiciones: las filas existentes se reutilizan por `external_id`). Los archivos ESPN se guardan bajo `data/raw/espn_public/` y los de BrazilianFootball bajo `data/raw/brazilianfootball_data/`.

**Huecos conocidos de la fuente (no inventados):** no hay Copa Colombia ni Copa MX en los repositorios revisados; las temporadas 2025-26 de FA Cup, EFL Cup, Coppa Italia, Copa del Rey, Europa League y Conference League y las ligas inglesas/españolas/italianas de 2026-27 se cubren ahora con ESPN salvo los casos sin datos en el marcador público; `it.3a`/`it.3b`/`it.3c` no tienen fuente reciente localizada (solo 2024-25 en OpenFootball); las ligas de Inglaterra/España/Italia en OpenFootball conservan su corte de resultados de 2026-27 (~2026-09-20) porque las temporadas existentes no se reescriben con proveedores complementarios; Copa Argentina solo tiene 2023 en OpenFootball (2024-2026 vienen de ESPN); Copa do Brasil combina OpenFootball (2023, 2025) y BrazilianFootball/Data (2024, 2026); no existe fuente de baseline ML real, por lo que esa casilla sigue sin marcar. Los archivos `openfootball/copa-libertadores` (archivo legado) y `openfootball/copa-sudamericana` (contiene datos de Bélgica) no se usaron; las copas CONMEBOL se toman de `openfootball/south-america`. En Football.TXT la hora se conserva como UTC sin conversión y los penales no se cuentan como goles (se prefiere el marcador de 90 minutos entre paréntesis); los partidos cancelados/aplazados/abandonados y las líneas `N.N.` sin equipos se omiten como incidencias controladas. En ESPN los horarios son UTC, el marcador con penales excluye la tanda y los partidos aplazados/cancelados/abandonados/suspendidos se omiten como incidencias; los equipos internacionales se guardan sin país. En BrazilianFootball los nombres `Equipo / UF` se normalizan a `Equipo UF`, el horario local de Brasilia se convierte a UTC (UTC-3) y los empates conservan el marcador publicado sin tanda de penales.

### Comandos reales (Windows/PowerShell desde la raíz)

```powershell
# 1. Dependencias Node y entorno Python
pnpm install
Copy-Item .env.example .env
pnpm --filter @matchmind/api exec prisma migrate deploy
python -m venv apps/analytics/.venv
apps/analytics/.venv/Scripts/python -m pip install -e "apps/analytics[dev]"

# 2. Servicios (dos terminales)
pnpm --filter @matchmind/api exec nest start   # API http://localhost:3001, Swagger /api/docs
pnpm build
pnpm --filter @matchmind/web start             # web http://localhost:3000 (desarrollo: pnpm --filter @matchmind/web dev)

# 3. Ollama (opcional)
ollama pull qwen3.5:4b                         # servicio local en http://127.0.0.1:11434
```

> La importación y el análisis se lanzan desde la interfaz (Centro de datos / Match Center) o desde la CLI. La API escribe en SQLite mediante Prisma; Python nunca escribe SQLite directamente. `INTERNAL_API_TOKEN` autentica las llamadas internas Python→NestJS (en producción debe cambiarse el valor por defecto).

```powershell
# Ingestión OpenFootball desde la CLI (equivalente a la UI)
apps/analytics/.venv/Scripts/python -m matchmind.cli providers
apps/analytics/.venv/Scripts/python -m matchmind.cli check --provider openfootball
# Sin --seasons se importan todas las temporadas disponibles de las competiciones indicadas
apps/analytics/.venv/Scripts/python -m matchmind.cli ingest --provider openfootball --competition co.1 --dry-run
apps/analytics/.venv/Scripts/python -m matchmind.cli ingest --provider openfootball --competition en.1 --seasons 2025-26,2026-27 --dry-run
apps/analytics/.venv/Scripts/python -m matchmind.cli ingest --provider openfootball --competition co.1,es.cup,uefa.cl
# Catálogo completo (29 competiciones, 179 temporadas, 55.761 partidos; ~45 s con red)
apps/analytics/.venv/Scripts/python -m matchmind.cli ingest --provider openfootball --all-competitions
apps/analytics/.venv/Scripts/python -m matchmind.cli validate-data

# Proveedores complementarios de temporadas recientes
apps/analytics/.venv/Scripts/python -m matchmind.cli check --provider espn_public
apps/analytics/.venv/Scripts/python -m matchmind.cli ingest --provider espn_public --dry-run
apps/analytics/.venv/Scripts/python -m matchmind.cli ingest --provider espn_public
apps/analytics/.venv/Scripts/python -m matchmind.cli check --provider brazilianfootball_data
apps/analytics/.venv/Scripts/python -m matchmind.cli ingest --provider brazilianfootball_data --dry-run
apps/analytics/.venv/Scripts/python -m matchmind.cli ingest --provider brazilianfootball_data

# Backtest walk-forward y subida de la evaluación
apps/analytics/.venv/Scripts/python -m matchmind.cli backtest --competition en.1 --min-train 80 --window 10 --upload

# Calidad TypeScript
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm --filter @matchmind/api test:e2e

# Calidad Python
cd apps/analytics
.venv/Scripts/python -m pytest -q
.venv/Scripts/ruff check src tests
.venv/Scripts/mypy
```

### Decisiones de frontend

- Next.js 16 (App Router) + Tailwind CSS v4; interfaz en español y sin mocks: todas las pantallas consumen datos reales de la API.
- Sistema visual propio y sobrio: tipografía **Geist Sans/Mono** (`geist`), rampa neutra slate, un único acento verde, iconografía `lucide-react` consistente y controles unificados (`.btn`, `.input`, `.select`, `.textarea`, `.panel`, `.inset`).
- Navegación lateral en escritorio y menú desplegable accesible en móvil/tablet (estado activo, cierre con Escape y enlace «Saltar al contenido»); en vistas maestro-detalle el detalle se muestra primero en pantallas pequeñas.
- **TanStack Query** para fetching, caché, invalidación y polling de importaciones y análisis activos.
- **Recharts** para el gráfico de barras 1X2, marcadores probables, curva de calibración y comparativas visuales, con colores alineados a los tokens de la interfaz.
- Componentes compartidos para estados de carga, vacío y error; enlaces profundos por query string (`/centro-datos?run=`, `/partidos?fixture=`, `/predicciones?prediction=`, `/analista-ia?analysis=`, `/equipos?team=`).

### Cobertura de datos y limitaciones conocidas

- Fuentes: OpenFootball (CC0-1.0) como base histórica (29 competiciones, 179 temporadas, 55.761 partidos; snapshots en `data/raw/openfootball/{season}/{competition}.{json|txt}`, incluido el `en.1.json` previo), más ESPN Public Scoreboard (`espn_public`, 19 competiciones y 29 temporadas recientes, `NEEDS_REVIEW`) y BrazilianFootball/Data (`brazilianfootball_data`, Copa do Brasil 2024 y 2026, CC BY 4.0 con atribución). Totales actuales: 29 competiciones, 210 temporadas, 1.824 equipos, 62.821 partidos y 224 archivos crudos. El detalle de cobertura y licencias está en §28.1, `docs/data-sources/providers.md` y `docs/data-sources/licenses.md`.
- La importación completa puede lanzarse desde el Centro de datos o con `--all-competitions`; el formulario permite filtrar por país/tipo, marcar competiciones concretas, usar «Solo la liga» o «Por defecto» y dejar temporadas vacías para importar todas las disponibles. Si se seleccionan varias competiciones, el selector de temporadas del Explorador y el calendario se filtran de forma coherente.
- Solo se dispone de calendario y marcadores (más ronda/fase y hora cuando la fuente existe): no hay xG, tiros, posesión, alineaciones, lesiones, sanciones ni cuotas. El resultado del modelo lo declara en `missingFields` y limita la calidad de datos. La hora de Football.TXT se interpreta como UTC sin conversión.
- En competiciones internacionales los equipos con sufijo de país (`Arsenal FC (ENG)`) comparten identidad con su liga doméstica cuando el nombre normalizado coincide; si la fuente usa un nombre distinto, pueden quedar como entidades separadas y registrarse una colisión de alias (26 incidencias en la importación completa), sin fusionar automáticamente.
- El único modelo es el baseline Poisson (`poisson-baseline-1`). No hay baseline ML ni XGBoost todavía; el backtest compara el modelo frente a un baseline empírico de frecuencias base. `Baseline ML evaluado antes de XGBoost` permanece sin marcar.
- La UI se verificó en Chromium con datos reales en escritorio y en ancho móvil/tablet (navegación desplegable, vistas maestro-detalle y estados de carga/error); no se probó en otros navegadores.
- La importación descarga archivos remotos de OpenFootball; sin red, dry-run/importación fallan de forma controlada mientras el resto de la plataforma sigue operativa. Los huecos de cobertura de la fuente se detallan en §28.1 y no se rellenan con datos simulados.
- Jugadores y Simulador de alineaciones permanecen como marcadores de posición fuera del alcance actual.
- `qwen3.5:4b` corre en local con Ollama; la validación de explicaciones comprueba los porcentajes citados contra el resultado guardado, pero no sustituye la revisión humana. Ollama sigue siendo opcional y su ausencia no bloquea la plataforma.
- El backtest se ejecuta bajo demanda con la CLI (no hay planificador periódico) y la evaluación se sube con `--upload`.

### Próxima entrega propuesta

1. Baseline ML (regresión logística 1X2 con features temporales) evaluado en walk-forward frente al baseline empírico antes de considerar XGBoost.
2. Pruebas e2e automatizadas del flujo completo (ingestión → análisis → explicación) y pruebas de componentes web.
3. Páginas de detalle de competición/temporada y ampliación de copas cuando la fuente publique nuevas temporadas (Copa Colombia, Copa MX, `it.3a/b/c` recientes), además de resolver la revisión legal de ESPN antes de habilitar su uso comercial o de entrenamiento ML.

