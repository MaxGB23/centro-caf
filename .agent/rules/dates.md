---
trigger: model_decision
description: Apply when working with dates, times, calendars, payments, packages, sessions, analytics, <input type="date">, timezone handling, or any logic where day boundaries, monthly calculations, or UTC vs local time (CDMX) may affect correctness.
---

# Temporal Semantics & Timezone Discipline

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