---
trigger: model_decision
description: Use these rules whenever working on analytics, metrics, or charts based on dates, time ranges, or historical data (payments, sessions, active clients, earnings), especially when SQL aggregations, `$queryRaw`, timezone handling, performance,orfreetier
---

# 📊 Analytics Rules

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