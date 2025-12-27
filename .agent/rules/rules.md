---
trigger: always_on
---

# Architectural & Refactor Rules

Este documento define reglas **obligatorias** de arquitectura, refactorización y fetching.
El agente debe **cumplirlas siempre** al crear, modificar o sugerir código.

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
