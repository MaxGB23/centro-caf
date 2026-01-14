# 📅 Gestión y Formateo de Fechas

## 1. Consistencia en Inputs
**Sugerencia:** Mover `formatSessionTimeInput` de `format.ts` a `date-helpers.ts` y renombrarlo para seguir la convención de sus pares técnicos.
- **Nuevo nombre:** `formatToLocalInputTime`

## 2. Segregación Estricta: Lógica vs. Presentación
La regla **"Date = Helper, String para usuario = Format"** es una barrera de seguridad arquitectónica.

- **Helpers (Lógica):** Se encargan de la "verdad" de los datos. Manejan zonas horarias (UTC vs CDMX), cálculos de fechas y preparación para la base de datos o componentes de formulario.
- **Format (Presentación):** Se encarga de la "estética". Maneja símbolos de moneda, nombres de meses en español y formatos cortos/largos.

> **Caso de las Gráficas:** Funciones como `formatChartWeek` en `format.ts` están realizando cálculos complejos (sumar 6 días, detectar cambios de mes). Esto es **Lógica** y debería delegarse.

**Lo ideal sería:**
1. **Helper:** Calcula el rango de la semana y devuelve un objeto `{ start: Date, end: Date }`.
2. **Format:** Recibe esas fechas y las transforma en un string legible.

## 3. Resumen de Sugerencias Concretas

### 🔄 Renombrar y Mover
1. `formatToLocalInputDate` (ya en helpers).
2. `formatToUTCInputDate` (ya en helpers).
3. `formatSessionTimeInput` $\rightarrow$ Mover a helpers como **`formatToLocalInputTime`**.

### 🧹 Limpiar `format.ts` de `new Date()`
Evitar que las funciones de presentación calculen días o semanas. Si existe un `setDate(d.getDate() + 6)`, esa lógica debe vivir en un helper.

### 🏷️ Nomenclatura Predictiva
- **`formatTo...Input...`** $\rightarrow$ **Helpers** (Uso técnico/máquina).
- **`format...`** (ej. `formatCurrency`, `formatDate`) $\rightarrow$ **Format** (Uso visual/humano).

### 🤔 ¿Por qué hacerlo?
Al centralizar la lógica, cualquier bug de "la fecha se movió un día" se resuelve inspeccionando únicamente `date-helpers.ts`, eliminando la incertidumbre en los archivos de UI.


## 🔍 Auditoría de `new Date()` y Sugerencias de Mejora

A continuación se detallan los puntos críticos donde se utiliza `new Date()` y cómo deberían refactorizarse para cumplir con la arquitectura de "Helpers vs Format":

### 1. `client-summary.tsx`
- **Ubicación:** `src/modules/clients/components/client-summary.tsx`
- **Código:** `const now = new Date();`
- **Problema:** Comparación directa con fechas de la base de datos sin asegurar que "ahora" se interprete en la zona horaria de CDMX.
- **Sugerencia:** Usar un helper `isPast(date)` o asegurar que `now` se obtenga mediante un helper que maneje el offset de Acámbaro.

### 2. `get-analytics-chart-data.ts`
- **Ubicación:** `src/modules/clients/queries/get-analytics-chart-data.ts`
- **Código:** `const endDate = new Date(); const startDate = new Date();`
- **Problema:** Los rangos de los gráficos pueden "cortarse" o "desplazarse" un día dependiendo de a qué hora el servidor ejecute la query (UTC vs Local).
- **Sugerencia:** Usar `getCDMXDailyRange()` o `getCDMXMonthRange()` de `date-helpers.ts` para garantizar que el "hoy" del gráfico coincida con el "hoy" del negocio.

### 3. `columns.tsx` (Clientes)
- **Ubicación:** `src/modules/clients/tables/columns.tsx`
- **Código:** `const isOverdue = sessionDate < new Date()`
- **Problema:** La lógica de "Cita Atrasada" es puramente cliente. Si el reloj del usuario está mal, el estatus visual será incorrecto.
- **Sugerencia:** Mover la lógica de comparación a un helper `isSessionOverdue(date)` para centralizar la validación.

### 4. `create-session-dialog.tsx`
- **Ubicación:** `src/modules/sessions/components/create-session-dialog.tsx`
- **Código:** `formatSessionTimeInput(new Date())` y `new Date(dateTimeString)`
- **Problema:** Mezcla formateo de UI con creación de objetos Date para guardado. 
- **Sugerencia:** 
    - Reemplazar `formatSessionTimeInput(new Date())` por `formatToLocalInputTime(new Date())` (moviendo la función a helpers).
    - Usar `parseLocalDay` o un helper específico para combinar fecha y hora en un objeto Date estandarizado.

### 6. `edit-session-dialog.tsx`
- **Ubicación:** `src/modules/sessions/components/edit-session-dialog.tsx`
- **Código:** `const dateObj = new Date(session.date || new Date())`
- **Problema:** Fallback de fecha basado en el sistema local.
- **Sugerencia:** Centralizar el fallback en un helper que devuelva la fecha "ahora" en CDMX.

### 7. `motivational-quote.tsx`
- **Ubicación:** `src/shared/components/motivational-quote.tsx`
- **Código:** `const day = new Date().getDate()`
- **Problema:** Riesgo bajo, pero inconsistente (la frase podría cambiar a una hora distinta para diferentes usuarios).
- **Sugerencia:** Si se busca consistencia total, usar un helper que devuelva el día del mes basado estrictamente en el huso horario del centro.







8️⃣ Por qué el estado isPending no cancela el cierre del modal (Dialog) al dar click fuera del modal

useTransition:

Vive en el componente del form

No tiene relación con Radix

No bloquea eventos de pointer

Radix no sabe que hay una mutation en curso.

9️⃣ Cómo controlar este comportamiento (parte clave)

Radix te da hooks explícitos para esto.

🔒 Opción correcta: interceptar onInteractOutside
<DialogPrimitive.Content
  onInteractOutside={(event) => {
    if (isPending) {
      event.preventDefault();
    }
  }}
>


Esto:

Cancela el cierre

Solo mientras isPending

🔥 Esta es LA forma correcta con Radix.

Alternativa: controlar open manualmente
const [open, setOpen] = useState(false);

<Dialog open={open} onOpenChange={setOpen} />


Y luego:

onOpenChange={(nextOpen) => {
  if (isPending) return;
  setOpen(nextOpen);
}}