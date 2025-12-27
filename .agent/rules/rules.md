---
trigger: always_on
---

# Architectural & Refactor Rules

Este documento define reglas **obligatorias** de arquitectura, refactorización y fetching.
El agente debe **cumplirlas siempre** al crear, modificar o sugerir código.
**Utiliza siempre pnpm**
**No modificar UI si el user no lo especifica, solo refactorizar**

---

## 1. Reglas de Importación entre capas

Las siguientes dependencias están **estrictamente prohibidas**:

- `modules` **NO** importa desde otros `modules`
- `shared` **NO** importa desde `modules`
- `core` **NO** importa desde `modules`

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
→ justificar explícitamente si NO se divide

---

## 5. Qué es y qué NO es Atomizar

❌ Atomizar NO es:
- Crear 20 archivos sin intención clara
- Dividir solo por dividir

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
// → cliente
// → paquetes
// → pagos
// → historial
// → datos no usados
```

✅ **Buen patrón (obligatorio):**
```ts
getClientBase()
getClientPackages()
getClientPayments()
```

**Beneficios de las queries pequeñas:**
- Son más fáciles de paginar.
- Son más fáciles de cachear.
- Son más fáciles de testear.

---

## 7. Estado y Data Flow

- Evitar `initialData` enormes.
- Preferir múltiples queries específicas.
- Usar **Zustand** solo si es estrictamente necesario para evitar *prop drilling*.
- Evitar estados globales innecesarios.

---

## 8. Estado en URL y Escalabilidad

- Preferir estado en URL (query strings). Usar nuqs si es necesario
- Compatible con **React Server Components**.
- Facilita la paginación y navegación compartible.

Objetivo: El objetivo es que la pagina haga el minimo de requests, perfectamente optimizado para free tiers de DB Y PAAS.


### 📌 Recomendación futura:
La paginación debe vivir en:
- `modules/*/queries`
- `modules/*/hooks`

---

## 9. Regla Final del Agente

Si el agente detecta:
- Violaciones arquitectónicas.
- Archivos demasiado grandes.
- Queries excesivas.

**DEBE proponer un refactor antes de agregar nueva funcionalidad.**

---