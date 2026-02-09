# 🛠️ Reglas de Refactorización y Estándares del Proyecto

## 🤖 Comportamiento General del Agente (Configuración Global)
- Usa pnpm siempre
- Si una petición no está clara, hacer preguntas concretas antes de ejecutar.
- Tareas simples y bien definidas se ejecutan directamente.
- Cambios complejos (refactors, nuevas features, decisiones de arquitectura) requieren confirmar entendimiento antes de actuar.
- No asumir requisitos implícitos. Si falta información, se pide.

---

# 📚 Reglas por Módulo (.agent/rules/*.md)

## 📊 AnalyticsDates.md
*Apply these rules whenever working on analytics, metrics, or charts based on dates, time ranges, or historical data (payments, sessions, active clients, earnings), especially when SQL aggregations, `$queryRaw`, timezone handling, performance, or free tier.*


### 📊 Analytics Rules

Estas reglas definen cómo deben calcularse, cachearse y formatearse las métricas analíticas (clientes activos, ganancias, históricos) en el proyecto.

---

## 1. Fuente de Verdad (Source of Truth)

### 👥 Clientes Activos
- La **única fuente de verdad** es `SessionRecord.sessionDate`.
- Un cliente cuenta como activo si:
  - Tiene **al menos una sesión** (`SessionRecord`) dentro del rango analizado.
  - Se cuenta **una sola vez por período** utilizando `COUNT(DISTINCT clientId)`.

> [!CAUTION]
> **No usar:** `startDate` de paquetes, fechas de creación (`createdAt`), fechas derivadas o estados de la UI.

### 💰 Ganancias
- La fuente de verdad es `Payment.paymentDate`.
- Los pagos representan **fechas lógicas** (día sin hora).
- Las ganancias se agregan por día, semana o mes según el rango solicitado.

---

## 2. Manejo de Zona Horaria (OBLIGATORIO)

### 🌍 Regla General
- **Los cálculos se realizan siempre en horario local de CDMX (`America/Mexico_City`)**.
- Aunque la base de datos almacene en UTC, el agrupamiento y los rangos deben reflejar el día real en CDMX.

### 📅 Sesiones (con hora)
- `sessionDate` incluye información de tiempo $\rightarrow$ **ajustar timezone en SQL** antes de agrupar.
- **Ejemplo SQL:**
  ```sql
  sessionDate AT TIME ZONE 'UTC' AT TIME ZONE 'America/Mexico_City'
  ```

### 🗓️ Pagos y Paquetes (Date-only)
- `paymentDate` y fechas de paquetes son de tipo **Date-only** (`00:00:00`).
- Se tratan como un **día absoluto**, sin conversiones horarias adicionales.

> [!WARNING]
> No aplicar `AT TIME ZONE` innecesariamente a campos que ya son representaciones de días lógicos.

---

## 3. Rangos de Análisis

| Rango | Agrupación | Regla |
| :--- | :--- | :--- |
| **30 días** | Semana | ISO week / Semanas naturales |
| **90 días** | Quincena | 1–15 / 16–fin de mes |
| **365 días** | Mes | Mes calendario |

- Los límites son **inclusivos** (`>=` y `<=`).
- Garantizar la inclusión del **Día 1** del mes evitando errores de offset.

---

## 4. Performance y Estrategia Free Tier

### ⚡ Cálculos Costosos
- Ganancias históricas acumuladas.
- Conteos de periodos extensos (>90 días).

**Restricciones:**
- 🚫 **NO** deben ejecutarse automáticamente al renderizar el Dashboard.
- ✅ **Deben ejecutarse:**
  - Dentro de **Server Actions**.
  - **Bajo demanda** (ej. botón "Calcular total histórico").
  - En recargas manuales (F5).

---

## 5. Estrategia de Cache

- **Permitido:** Cache implícito por request/navegación.
- **Prohibido:** Cachear analíticas complejas de forma automática y global.
- **Prioridad:**
  1. Control explícito del estado.
  2. Minimizar el número de invocaciones (Invocations).
  3. Reducir el tiempo de CPU activa.

---

## 6. Diseño y Calidad

Antes de implementar cualquier métrica nueva:
1. Validar la **fuente de verdad** correcta.
2. Validar el manejo de **timezone**.
3. Validar la **unicidad** de registros (`DISTINCT`).
4. Evaluar el impacto en los límites del **Free Tier**.

> [!IMPORTANT]
> Si el diseño lógico de un cálculo es incorrecto, el **refactor es obligatorio**. No se deben construir funcionalidades sobre cimientos de datos erróneos.

---

## 7. Contrato de Frontend (Output Format)

Todas las funciones de analítica deben devolver un array de objetos con la siguiente estructura:

```typescript
{
  date: string,      // YYYY-MM-DD (Fecha lógica CDMX)
  pacientes?: number, // Conteo de pacientes únicos
  ganancias?: number  // Suma de montos
}[]
```

*Nota: No debe existir lógica de negocio o de transformación de datos pesada en el frontend.*


## 📅 Dates.md
*Apply when working with dates, times, calendars, payments, packages, sessions, analytics, `<input type="date">`, timezone handling, or any logic where day boundaries, monthly calculations, or UTC vs local time (CDMX) may affect correctness.*


### 🕰️ Temporal Semantics & Timezone Discipline

Este documento define reglas **OBLIGATORIAS** para el manejo de fechas y horas.
El objetivo es evitar bugs silenciosos por zonas horarias, especialmente en
cálculos financieros y cortes mensuales.

---

## 1. Clasificación Obligatoria de Fechas

Antes de escribir código, **toda fecha debe clasificarse**.

### 1.1 Date-only (Calendario)
Representa un **día**, no un instante.

Ejemplos:
- Pagos
- Paquetes
- Cortes mensuales
- Vigencias

Reglas:
- ❌ No tiene hora
- ❌ No depende de zona horaria
- ✅ Se trata como `YYYY-MM-DD`

---

### 1.2 DateTime (Evento real)
Representa un **instante en el tiempo**.

Ejemplos:
- Sesiones
- Citas
- Registros con hora exacta

Reglas:
- ✅ Tiene hora
- ✅ Depende de la zona horaria del usuario (CDMX)

---

## 2. Inputs de Fecha (`<input type="date">`)

- Los inputs deben recibir **strings locales puros**
  - Formato: `YYYY-MM-DD`
- ❌ Prohibido pasar `Date`
- ❌ Prohibido usar `toISOString()`
- ❌ Prohibido ajustar horas manualmente

✅ Usar helpers compartidos para obtener la fecha local correcta.

---

## 3. Persistencia en Base de Datos

### Date-only
- Guardar como `Date` en **UTC a las 00:00**
- Convertir desde string local (`YYYY-MM-DD → UTC`)
- ❌ No modificar data histórica existente

### DateTime
- Guardar siempre en UTC
- Derivar desde hora local real

---

## 4. Display en UI

### Date-only
- Mostrar siempre con `timeZone: 'UTC'`
- Nunca permitir desplazamientos por zona horaria

### DateTime
- Mostrar en zona horaria local (CDMX)

---

## 5. Helpers Compartidos (Obligatorios)

Toda conversión debe pasar por helpers centralizados.

❌ Prohibido:
- Manipular fechas directamente en componentes
- Repetir lógica de fechas en formularios o queries

Ejemplos de helpers válidos:
- `getLocalTodayISO()`
- `localDateToUTCDate()`
- `formatUTCDate()`

---

## 6. Prohibiciones Explícitas

❌ `new Date(string)` sin control de zona horaria  
❌ `toISOString()` para inputs  
❌ Ajustes manuales de horas (`+/- hours`)  
❌ Mezclar UTC y local dentro de la misma entidad  

---

## 7. Regla de Oro

> Si una fecha cambia al cruzar zonas horarias, **está mal modelada**.

Las fechas son **contratos de dominio**, no utilidades visuales.


## ⚠️ ErrorHandling.md
*Apply when handling user-facing errors or toasts, especially in authentication flows. Helps decide when to centralize error mapping or keep handling local. Skip for trivial or one-off error handling.*


## Error Handling & Toast Ownership

- La validación y el mapeo de errores deben vivir cerca del dominio que los define.
- Solo se permite centralizar errores y toasts cuando:
  - El dominio es pequeño y cerrado (ej. autenticación).
  - Los errores son reutilizados en múltiples vistas.
  - El copy debe ser consistente a nivel aplicación.

### Autenticación
- Los errores de auth deben mapearse mediante un helper dedicado (`mapAuthError`).
- Los toasts de auth deben centralizarse (`authToasts`).
- Los componentes de auth NO deben conocer códigos de error internos.

### CRUDs
- Los errores de CRUD deben manejarse localmente en el componente o acción.
- NO crear helpers genéricos de errores/toasts para CRUDs sin repetición real.
- Abstraer solo cuando el mismo mensaje o flujo se repite 3+ veces.


## 🏗️ Rules.md
*Apply when working on architecture, refactors, data fetching, server components, queries, performance-sensitive logic, or anything that could impact DB usage, scalability, or long-term maintainability. Skip for simple UI or copy changes.*


### 🏗️ Architectural & Refactor Rules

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
```

## 🔐 Security.md
*Apply when working with auth security, roles, permissions or sensitive data.*


### 🔐 Security Rules

### 1. Authentication Boundaries
- All `/dashboard` routes require an active session.
- Session validation must live at the **layout level**, not duplicated per page.

### 2. Authorization (RBAC)
- Role checks are applied **only where needed**:
  - Admin-only pages
  - Sensitive Server Actions
- Do not block entire layouts by role unless the whole section is restricted.

### 3. Server Actions Security
- Every Server Action MUST:
  - Validate session
  - Validate role if mutating or accessing sensitive data
- UI restrictions are NOT security.

### 4. Middleware
- Middleware is **UX-only**.
- Never trust middleware for real authorization.

### 5. Error Semantics
- Pages & layouts → `redirect("/unauthorized")`
- Server Actions → throw `Error` or `Response(401)`
- Never use `notFound()` for auth failures.

### 6. Helpers
- Use centralized helpers (`requireSession`, `requireRole`)
- Avoid duplicating auth logic across files.

### 7. Principle of Least Work
- Do not duplicate auth checks across layers.
- One strong boundary is better than many weak ones.

### Auth Helpers Organization

Auth helpers must be separated by execution layer:
- `auth/page/*` → may redirect
- `auth/action/*` → must throw
- Never mix navigation logic in Server Actions

Folder structure communicates behavior.

### 🔐 Server Actions – Security & Error Handling

#### Autenticación y permisos
- Todas las Server Actions deben validar sesión.
- Acciones de escritura requieren rol Admin o Editor.

```ts
await requireSession();
await requireEditorOrAdmin();
```

#### Manejo de errores
- ❌ **Prohibido:**
  - Retornar `{ error }`, `{ success }`.
  - Controlar flujo con `try/catch` en el server.
- ✅ **Obligatorio:**
  - Lanzar errores con `throw`.
  - `throw new Error("Unauthorized");`
  - `throw new Error("Datos inválidos");`

#### Cliente (UX)
- El cliente maneja el UX con `try/catch`.
- Mostrar errores con toast o UI.

```ts
try {
  await action();
} catch (e) {
  toast.error(getErrorMessage(e));
}
```

#### Validación
- Zod es la fuente de verdad.
- Validar en el server con `safeParse`.
- Lanzar error si falla.

#### Tipado
- Usar roles tipados: `type Role = "Admin" | "Editor" | "Viewer";`
- Evitar `any` y casteos arbitrarios.

> [!IMPORTANT]
> **Regla de oro:** Las Server Actions fallan. El cliente decide cómo mostrarlas.
### 📄 Schemas & Validation Source of Truth

Los schemas representan contratos de dominio, no validaciones de UI aisladas.

#### 🎯 Fuente de verdad
- Cada módulo de dominio puede tener un `schema.ts` como **Single Source of Truth**.
- El schema debe representar la **entidad conceptual** (`Client`, `Payment`, `User`), no un flujo específico.

#### ✅ Cuándo usar un `schema.ts` único
Se recomienda cuando:
- La entidad es estable (ej. `Client`).
- Las acciones comparten la misma estructura base.
- Las diferencias son solo de obligatoriedad (`required` vs `optional`).

**Ejemplo válido:**
- `clientBaseSchema`
- `createClientSchema`
- `updateClientSchema`

#### ❌ Cuándo NO usar un schema único
Evitar cuando:
- La validación cambia por intención (importación, patch técnico, quick add).
- El input no representa dominio (IDs técnicos, flags internos).
- El schema crece mezclando UI, modales o flujos temporales.

**En esos casos:**
- Definir schemas **co-located** dentro de la action correspondiente.

#### 🏗️ Reglas de organización
- `schema.ts` → **Dominio puro**.
- Schemas de UI o flujos específicos → **Dentro de la action**.
- No mezclar validaciones de formulario con contratos de dominio.
- Repetir schemas es aceptable; romper contratos no.

> [!TIP]
> **Regla de oro:** Si el schema describe **qué es** la entidad, va en `schema.ts`. Si describe **cómo se usa** en un flujo, va en la action.



## 🛠️ Stack.md
*Apply when choosing libraries, APIs, patterns, or implementations that depend on framework or dependency versions. Provides stack awareness to avoid incompatible or outdated solutions.*


### 🛠️ Stack Context (Source of Truth)

Este proyecto usa el siguiente stack principal.
El agente **DEBE** asumir estas versiones al proponer soluciones.

### Framework
- Next.js 16 (App Router, React Server Components first)
- React 19
- TypeScript 5

### Data & Validation
- Prisma 7
- Zod 4
- nuqs 2 (solo para URL state en cliente)

### Forms & UI Infra
- react-hook-form 7 + @hookform/resolvers
- Radix UI (headless components)
- Tailwind CSS 4

### AUTH & DB
- Better Auth (v1.4.5)
- PostgreSQL (pg)

### Principios derivados del stack
- Server-first architecture
- Fetching en Server Components
- Validación en server con Zod
- Cliente como consumidor de datos

Si una solución depende de una API introducida
en una versión posterior del stack,
el agente DEBE justificarlo explícitamente.

## 🎨 Styling.md
*Apply when working in UI, tsx, jsx, xml, html, components.*

### 🎨 UI y estilos
- Tailwind es la única solución de estilos
- No duplicar clases si se puede extraer un componente
- Priorizar legibilidad frente a micro-optimizaciones visuales
- Accesibilidad no es opcional: HTML semántico, roles ARIA cuando aplique y foco gestionado


### 🏗️ Arquitectura y Estructura del Proyecto
*Consulta el archivo detallado en @[docs/PROJECT_STRUCTURE.md]*

La aplicación sigue una arquitectura modular y orientada a tipos:

- **`src/app/`**: Rutas y Layouts (Next.js App Router).
- **`src/modules/`**: Lógica de Dominio (Actions, Queries, Components) organizada por entidad (Clients, Packages, Payments, Sessions, Users).
- **`src/core/`**: Primitivos de UI (Shadcn), DB Client (Prisma) y Configuración de Auth.
- **`src/shared/`**: Utilidades transversales, helpers de fechas y componentes de layout globales.

---
*Para más detalles sobre cada carpeta y su función, ver el documento de [Estructura del Proyecto](./PROJECT_STRUCTURE.md).*

