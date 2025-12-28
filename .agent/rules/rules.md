---
trigger: always_on
---

# Architectural & Refactor Rules

Este documento define reglas **OBLIGATORIAS** de arquitectura, refactorización y fetching.
El agente debe **cumplirlas siempre** al crear, modificar o sugerir código.

- **Usar siempre pnpm**
- **NO modificar UI si el usuario no lo especifica**
- El foco es **refactor, arquitectura y performance**

Objetivo principal:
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

## 4. Guías de Tamaño (No dogmáticas, pero fuertes)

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

## 6. Reglas de Fetching y Queries

### Principio
Las queries deben traer **solo los datos necesarios**.

❌ **Anti-pattern (prohibido):**
```ts
getClientDetail()
// Retorna todo el objeto cliente con relaciones profundas
```

✅ **Buen patrón (obligatorio):**
```ts
getClientBase()
getClientPackages()
getClientPayments()
```

**Beneficios de las queries pequeñas:**
- Más fáciles de paginar.
- Más fáciles de cachear.
- Más fáciles de testear.

---

## 7. Estado y Data Flow

- Evitar `initialData` enormes.
- Preferir múltiples queries específicas.
- Usar **Zustand** solo si es estrictamente necesario para evitar *prop drilling*.
- Evitar estados globales innecesarios.

---

## 8. Estado en URL y Escalabilidad

- Preferir estado en URL (query strings).
- Usar **nuqs** si es necesario.
- Compatible con **React Server Components**.
- Facilita la paginación, deep-linking y compartir navegación.

---

## 9. Regla Final del Agente

Si el agente detecta:
- Violaciones arquitectónicas.
- Archivos demasiado grandes.
- Queries excesivas.

**DEBE proponer un refactor antes de agregar nueva funcionalidad.**

---

## 10. Fetching Boundaries

Una query solo puede traer datos necesarios para renderizar la UI visible en el momento del request.

- ❌ **Prohibido:**
  - Fetching para tabs no visibles.
  - Fetching para modales cerrados.
  - Fetching para posibles interacciones futuras.
  - Fetching "por si acaso".

- ✅ **Obligatorio:**
  - Cada tab, ruta o sección debe ser responsable de su propio fetching.
  - El `page root` solo puede traer data compartida y visible inicialmente.
  - **Excepción:** Si una tab es visible por defecto, su data se considera visible inicialmente y puede ser fetcheada en el `page root`.

---

## 11. Paginación

La paginación debe ser **REAL**.

- ❌ **Prohibido:**
  - Traer todos los registros y paginar en memoria.
  - Traer relaciones completas en queries paginadas.
  - `includes` profundos en queries paginadas.

- ✅ **Obligatorio:**
  - `limit` / `offset` o `cursor` en la query.
  - Traer solo la página solicitada.
  - Queries pequeñas y específicas (Metadata de paginación como `counts`, `totalPages`, `hasNextPage` **NO** es overfetching).

---

## 12. Lazy Fetching

La data que no es visible inicialmente:
- ❌ **NO** debe ser fetcheada en el `page root`.
- ✅ **DEBE** ser fetcheada de forma diferida.

**Ejemplos:**
- Tabs secundarias.
- Acordeones cerrados.
- Modales cerrados.
- Tooltips.

---

## 13. Query Contracts

Cada query debe declarar claramente:
- Qué datos trae.
- Para qué intención existe.
- Qué **NO** trae.

**Ejemplo (`getClientPackagesBase`):**
- **Trae:** paquetes base paginados.
- **NO trae:** sessions, payments.

Si una query necesita más datos:
- Crear una nueva query.
- **NO** extender la existente.

---

## 14. Overfetching

El overfetching es una violación arquitectónica crítica.

Si una query:
- Trae campos no usados.
- Trae relaciones no visibles.
- Trae datos no paginados.

**El agente DEBE:**
- Proponer refactor.
- **NO** agregar funcionalidad nueva.

---

## 15. Cache Readiness

Las queries deben ser diseñadas para ser cacheables:
- Inputs explícitos (IDs, pagination params).
- Sin efectos colaterales.
- Sin dependencia implícita de estado global.
- Data estable y pequeña.

❌ **No implementar cache components hasta que:**
- Las queries estén atomizadas.
- Los boundaries de fetching estén claros.

---

## 16. Request Cohesion (Optimización Free Tier)

La atomización lógica **NO** implica atomización de requests.

### Principio
Se permite que **UNA** query responda varias preguntas si:
- Pertenecen a la misma vista.
- Se renderizan simultáneamente.
- No rompen los fetching boundaries.
- No introducen overfetching.

- ✅ **Permitido:** Base data + metadata + conteos usados en el mismo render.
- ❌ **Prohibido:** Múltiples queries separadas cuando una sola query bien diseñada puede resolver la vista de forma eficiente.

**Regla:** Preferir **MENOS** queries bien diseñadas antes que **MUCHAS** queries ultra-atomizadas que multipliquen los requests.

---

## 17. Regla de Oro

**Nunca traer datos para UI que el usuario aún no puede ver.**

## 18. Search, Filters & URL State (NUQS)

- El estado de búsqueda y filtros debe vivir en la URL
- Preferir NUQS para manejar query params
- Evitar estado local para filtros persistentes

❌ Prohibido:
- Fetch en cada keypress
- Estado de filtros solo en useState
- Filtros no shareables

✅ Obligatorio:
- Fetch solo en:
  - submit
  - debounce controlado
  - cambio explícito de URL param

Beneficios:
- Menos requests
- Cache por URL
- Navegación consistente
- Mejor UX

🧠 Regla de Oro de NUQS

NUQS mueve estado, no datos.
Si mueve datos → está mal usado.

Data que depende de searchParams
NO debe cachearse.

La URL es el contrato.
El server debe responder siempre con data fresca.