---
trigger: model_decision
description: Apply when working on architecture, refactors, data fetching, server components, queries, performance-sensitive logic, or anything that could impact DB usage, scalability, or long-term maintainability. Skip for simple UI or copy changes.
---

# Architectural & Refactor Rules

Este documento define reglas OBLIGATORIAS cuando se trabaja en:
- arquitectura
- refactors
- fetching
- lógica server
- performance o DB
- **Usar siempre pnpm**
- **NO modificar UI si el usuario no lo especifica**
- El foco es **refactor, arquitectura y performance**

## Objetivo Principal
👉 **Minimizar requests a DB y PaaS**  
👉 **Optimizar para free tiers**  
👉 **Preparar el código para React Server Components y cache futuro**



---

## 1. Reglas de Importación entre Capas

Las siguientes dependencias están **estrictamente prohibidas**:

- `modules` ❌ NO importa desde otros `modules`
- `shared` ❌ NO importa desde `modules`
- `core` ❌ NO importa desde `modules`

### Principio
Las dependencias solo pueden ir **de afuera hacia adentro**.
Nunca al revés.

Si una dependencia viola esta regla:
→ **refactorizar**  
→ **extraer a `shared` o `core`**  
→ **invertir la dependencia**

---

## 2. Regla Fundamental de Atomización

**Un archivo debe responder UNA sola pregunta.**

Ejemplos de preguntas válidas:
- ¿Renderiza UI?
- ¿Transforma datos?
- ¿Hace una query?
- ¿Valida inputs?
- ¿Orquesta lógica?

❌ Un archivo **NO** debe responder 3–4 de estas a la vez.

⚠️ Atomizar lógica **NO implica** atomizar requests.
La atomización nunca debe aumentar llamadas a DB.

---

## 3. Regla de Refactor Obligatorio

Si un archivo cumple **al menos una** de las siguientes condiciones,
el agente **DEBE dividirlo**:

- Tiene más de una responsabilidad
- Cuesta entender qué hace
- Contiene partes reutilizables mezcladas
- Supera ~150 líneas
- Mezcla UI + lógica + fetching

El refactor debe separar el archivo **por intención**, no por tipo técnico.

---

## 4. Guías de Tamaño (No dogmáticas)

Estas métricas son **indicadores de alerta**, no dogmas.

### Componentes React
- Ideal: ≤ 150 líneas
- Warning: > 200 líneas

### Server Actions / Queries
- Ideal: 80–120 líneas

### Utils / Helpers
- Ideal: ≤ 50 líneas

⚠️ Si se supera el límite:
→ evaluar atomización  
→ justificar explícitamente si **NO** se divide

---

## 5. Qué es y qué NO es Atomizar

❌ Atomizar NO es:
- Crear muchos archivos sin intención clara
- Dividir solo por dividir
- Forzar múltiples queries innecesarias

✅ Atomizar SÍ es:
- Separar por **responsabilidad**
- Separar por **intención**
- Facilitar lectura, testeo y reutilización

---

## 6. DRY (No Dogmático)

DRY aplica a:
- Reglas de negocio
- Validaciones
- Queries
- Contratos de datos

DRY **NO** aplica a:
- UI simple
- Helpers triviales
- Código experimental
- Casos donde la abstracción reduce legibilidad

❗ Repetir código corto es aceptable.  
❌ Repetir conocimiento no lo es.

---

## 7. Types & Domain Contracts

Los types representan **contratos**, no decoración.

### Cuándo extraer un type
- Se usa en **más de un archivo**.
- Representa **dominio** (entidades, estados, params, inputs).
- Se comparte entre server / client, queries / UI, validación / consumo.

### Cuándo NO extraer un type
- Props locales de un componente.
- Types usados en un solo archivo.
- Types acoplados a una implementación específica.

### Organización
- Preferir **co-location** (junto al dominio).
- Evitar carpetas `/types` genéricas sin intención clara.
- Un archivo de types representa **un concepto**, no muchos.

Cuando un type puede inferirse desde Zod, **Zod es la fuente de verdad**.

### 7.1 Prohibición de `any` en Contratos de Datos

❌ Está prohibido usar `any` en:
- Props que cruzan Server → Client
- Resultados de queries
- Inputs/outputs de server actions
- Estructuras que representen dominio (clientes, pagos, sesiones, etc.)

Estos lugares representan **contratos**, no implementación interna.

✅ Alternativas permitidas:
- Types explícitos por intención (no modelos completos de DB)
- `unknown` como solución temporal (requiere validación antes de uso)
- Types inferidos desde Zod (`z.infer<typeof schema>`)

⚠️ `any` solo es aceptable en:
- Código experimental o temporal
- Prototipos locales
- Legacy claramente marcado para refactor

📌 Regla de oro:
Repetir tipos es aceptable.  
Perder contratos de datos no lo es.

### 7.2 Prohibición de Modelos de Dominio Inline en Props

❌ Está prohibido definir **estructuras de dominio complejas inline** en:
- Props de componentes
- Interfaces locales de vistas
- Firmas de funciones que consumen datos del server

Ejemplos prohibidos:
- Objetos profundamente anidados definidos directamente en `Props`
- Types que replican la forma de la DB dentro de componentes
- Props que exponen relaciones completas (`client.packages.payments.sessions`)
- Interfaces grandes que describen entidades completas dentro de la UI

📌 Regla:
Si un type representa **datos que vienen del server**,  
👉 **NO** debe definirse inline en el componente.

✅ En su lugar:
- Extraer un type por **intención** (ej. `ClientDetail`, `ClientSummary`, `ClientHistory`)
- Ubicarlo junto a la query o dominio correspondiente
- Limitar el shape estrictamente a lo que la UI necesita

⚠️ Excepciones permitidas:
- Props puramente de UI
- Objetos pequeños (1 nivel, 3–4 campos máximo)
- Uso estrictamente local sin semántica de dominio

🎯 Objetivo:
Evitar acoplar la UI a la forma interna de la DB o queries  
y mantener contratos de datos claros, explícitos y evolutivos.


---

## 8. Validación de Inputs (Server First)

Todo input que:
- Venga de la URL
- Venga del usuario
- Afecte queries o fetching

**DEBE** validarse en el server antes de llegar a DB o lógica de negocio.

### Reglas
- Usar **Zod** como única fuente de verdad.
- Validar antes de cualquier query o mutación.
- En caso de input inválido:
  - fallback a defaults seguros **o**
  - error controlado (nunca crash).

### Logging
- Errores de validación:
  - ✅ Solo en `development`
  - ❌ Nunca en producción

---

## 9. Estado y Data Flow

- Evitar `initialData` enormes.
- Preferir queries específicas.
- Usar Zustand solo si evita *prop drilling* real.
- Evitar estados globales innecesarios.

---

## 10. Estado en URL y Escalabilidad

- Preferir estado en URL (query strings).
- Usar **nuqs** solo para sincronización en cliente.
- Compatible con React Server Components.

❗ NUQS mueve estado, no datos.
La validación real de searchParams **DEBE** hacerse con Zod en el server.

❌ Prohibido:
- Fetch en cada keypress

---

## 11. Server / Client Boundaries

- Fetching y validación:
  - ✅ En Server Components o utilities de server.
  - ❌ Nunca en Client Components.

- Client Components:
  - Consumen datos ya validados.
  - Manejan solo UI y estado local.

---

## 12. Fetching Boundaries

Una query solo puede traer datos necesarios para renderizar la UI visible en el momento del request.

❌ **Prohibido**:
- Fetching para tabs no visibles.
- Fetching para modales cerrados.
- Fetching para posibles interacciones futuras.
- Fetching "por si acaso".

✅ **Obligatorio**:
- Cada tab o sección maneja su propio fetching.
- El page root solo trae data visible inicialmente.

  - **Excepción:** Si una tab es visible por defecto, su data se considera visible inicialmente y puede ser fetcheada en el `page root`.

---

## 13. Paginación

La paginación debe ser **REAL**.

❌ Prohibido:
- Traer todos los registros y paginar en memoria.
- Traer relaciones completas en queries paginadas.
- `includes` profundos en queries paginadas.

✅ Obligatorio:
  - `limit` / `offset` o `cursor` en la query.
  - Traer solo la página solicitada.
  - Queries pequeñas y específicas (Metadata de paginación como `counts`, `totalPages`, `hasNextPage` **NO** es overfetching).

---

## 14. Query Contracts

Cada query debe declarar:
- Qué datos trae.
- Para qué intención existe.
- Qué **NO** trae.

Si una query necesita más datos:
- Crear una nueva query.
- ❌ NO extender la existente.

---

## 15. Overfetching

El overfetching es una violación arquitectónica crítica.

Si una query:
- Trae campos no usados.
- Trae relaciones no visibles.
- Trae datos no paginados.

El agente **DEBE** proponer refactor antes de agregar funcionalidad.

---

## 16. Cache Readiness

Diseñar queries para ser cacheables:
- Inputs explícitos.
- Sin efectos colaterales.
- Data pequeña y estable.

❌ No implementar cache hasta que los boundaries estén claros.

---

## 17. Request Cohesion (Free Tier Optimization)

La atomización lógica **NO** implica atomización de requests.

Se permite una sola query si:
- Los datos pertenecen a la misma vista.
- Se renderizan juntos.
- No rompen los fetching boundaries.
- No introducen overfetching.

- ✅ **Permitido:** Base data + metadata + conteos usados en el mismo render.
- ❌ **Prohibido:** Múltiples queries separadas cuando una sola query bien diseñada puede resolver la vista de forma eficiente.

**Regla:** Preferir **MENOS** queries bien diseñadas antes que **MUCHAS** queries ultra-atomizadas que multipliquen los requests.

---

## 18. Regla de Oro

**Nunca traer datos para UI que el usuario aún no puede ver.**

---

## 19. Regla Final del Agente

Si el agente detecta:
- Violaciones arquitectónicas
- Overfetching
- Queries innecesarias

**DEBE proponer refactor antes de agregar nueva funcionalidad.**

---

## 20. HTML Semántico (No Dogmático)

El HTML semántico es parte de la arquitectura del markup.

### Obligatorio en:
- Layouts y páginas
- Formularios
- Listados, tablas y navegación
- Componentes estructurales compartidos

### Reglas básicas:
- Usar `<header>`, `<main>`, `<nav>`, `<section>`, `<footer>` cuando aplique
- Usar `<button>` para acciones (no `<div>` clickeable)
- Usar `<a>` solo para navegación real
- Formularios con `<form>`, `<label>`, `<fieldset>` cuando corresponda
- Inputs con `id` + `label`

❌ Prohibido:
- `<div>` para acciones interactivas
- Click handlers en elementos no interactivos sin rol
- Estructuras grandes sin semántica (`div soup`)

⚠️ No dogmático:
- No refactorizar solo por semántica si no hay cambio funcional
- Componentes pequeños puramente visuales pueden usar `<div>`

🎯 Objetivo:
- Accesibilidad por defecto
- Menos deuda de UI
- Markup más legible y mantenible

---
## Server-Only Boundaries

Todo archivo que:

- Acceda a Prisma o DB
- Use variables de entorno privadas
- Contenga lógica de analytics
- Use `"use cache"`
- Defina queries o cálculos críticos

**DEBE** incluir en la primera línea:

```ts
import 'server-only'
