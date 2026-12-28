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
