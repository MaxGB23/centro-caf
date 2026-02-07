# 🧠 Estrategia de Gestión de Sesiones: Asistencia, Cancelaciones y Reagendamiento

Este documento refina la estrategia para la gestión de sesiones, centrándose en simplificar el flujo común, prevenir errores y dar utilidad real al estado "Cancelada".

---

## 0. Definición Formal de Estados de Sesión (⚠️ FUNDAMENTAL)

Esta sección establece la **semántica oficial** de cada estado de sesión y las reglas del sistema.

### 0.1 Estados de Sesión

```typescript
enum SessionStatus {
  Pendiente,    // Agendada, no ha ocurrido aún pero SÍ cuenta para el total de sesiones max del paquete
  Asistida,     // Completada exitosamente (consume crédito)
  Cancelada,    // Cancelada a tiempo (NO consume crédito, libera cupo)
  // Futuro: NoShow? (No vino, consume crédito con penalización)
}
```

**Descripción detallada:**

| Estado | Descripción | Consume Crédito | Cuenta para Cupo | Caso de Uso |
|--------|-------------|-----------------|------------------|-------------|
| **Pendiente** | Sesión agendada para el futuro | ❌ No (aún) | ✅ Sí | Cliente tiene cita programada |
| **Asistida** | Sesión completada exitosamente | ✅ Sí | ✅ Sí | Cliente asistió a la sesión |
| **Cancelada** | Sesión cancelada con anticipación | ❌ No | ❌ No | Cliente avisó que no puede asistir |

### 0.2 Invariantes del Sistema

Estas reglas **DEBEN** cumplirse en todo momento:

```typescript
// Invariante 1: El cupo disponible nunca puede ser negativo
availableSlots >= 0

// Invariante 2: El cupo disponible se calcula excluyendo canceladas
availableSlots = totalSessions - count(WHERE status IN ('Asistida', 'Pendiente'))

// Invariante 3: Las sesiones canceladas NO cuentan para el límite del paquete
count(WHERE status IN ('Asistida', 'Pendiente')) <= totalSessions

// Invariante 4: Las sesiones completadas solo incluyen asistidas
completedSessions = count(WHERE status = 'Asistida')

// Invariante 5: No se puede marcar como "Asistida" una sesión ya "Asistida"
// (prevenir duplicación de consumo)
```

### 0.3 Diagrama de Transiciones de Estado

```
                    ┌─────────────┐
                    │  Pendiente  │ ◄── Estado inicial al crear sesión
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
              ▼            ▼            ▼
       ┌──────────┐  ┌──────────┐  ┌──────────┐
       │ Asistida │  │Cancelada │  │ Eliminar │
       └──────────┘  └──────────┘  └──────────┘
            │             │              │
            │             │              │
            ▼             ▼              ▼
       (Consumido)   (Liberado)    (Cupo liberado)
       
       
  ⚠️ NOTA: Las flechas muestran acciones rápidas (1 clic).
           El dialog "Editar Sesión" permite transiciones bidireccionales.
```

**Transiciones válidas:**

| Desde | Hacia | Acción Rápida | Edición Completa | Efecto en Cupo |
|-------|-------|---------------|------------------|----------------|
| Pendiente | Asistida | ✅ Sí | ✅ Sí | Mantiene ocupado |
| Pendiente | Cancelada | ✅ Sí | ✅ Sí | Libera cupo |
| Pendiente | (Eliminar) | ✅ Sí | ✅ Sí | Libera cupo |
| **Asistida** | **Pendiente** | ❌ No | ✅ **Sí (corregir error)** | Libera cupo |
| **Asistida** | **Cancelada** | ❌ No | ✅ **Sí (corregir error)** | Libera cupo |
| **Cancelada** | **Pendiente** | ❌ No | ✅ **Sí (reagendar)** | Ocupa cupo |
| Cancelada | Asistida | ❌ No | ✅ Sí | Ocupa cupo |

**⚠️ Reglas de Transición:**

**Acciones Rápidas (Botones de 1 clic):**
- ✅ Pendiente → Asistida (Marcar asistencia)
- ✅ Pendiente → Cancelada (Cancelar cita)
- ❌ Asistida → Cualquier otro estado (bloqueado)
- ❌ Cancelada → Cualquier otro estado (bloqueado)

**Edición Completa (Dialog "Editar Sesión" - PUT):**
- ✅ **Asistida → Pendiente** (Permitido para corregir errores)
- ✅ **Asistida → Cancelada** (Permitido para corregir errores)
- ✅ Cancelada → Pendiente (Permitido para reagendar)
- ✅ Cualquier estado → Cualquier estado (Control total)

**Justificación:**
- **Acciones rápidas:** Restringidas para prevenir errores accidentales (1 clic sin confirmación)
- **Edición completa:** Flexible para permitir correcciones (requiere abrir dialog, cambiar dropdown, confirmar)

**Caso de Uso Común:**
1. Usuario marca "Asistida" por error con botón rápido
2. Abre "Editar Sesión" (ícono de lápiz)
3. Cambia status de "Asistida" → "Pendiente"
4. Guarda cambios
5. ✅ Sesión corregida, cupo recalculado automáticamente

### 0.4 Diferencia: "Cancelar" vs "Eliminar"

Esta es una distinción crítica que causa confusión:

| Acción | Efecto en DB | Efecto en Cupo | Registro Histórico | Caso de Uso |
|--------|--------------|----------------|-------------------|-------------|
| **Cancelar** | Cambia `status` a "Cancelada" | ✅ Libera cupo | ✅ Mantiene registro | Cliente avisó que no puede asistir |
| **Eliminar** | Borra el registro de la DB | ✅ Libera cupo | ❌ Pierde registro | Error al crear, sesión duplicada |

**Cuándo usar cada una:**

- **Cancelar (Recomendado):**
  - Cliente avisa que no puede asistir
  - Quieres mantener historial de citas canceladas
  - Para analytics (tasa de cancelación)
  
- **Eliminar (Excepcional):**
  - Error al crear la sesión (fecha incorrecta, duplicado)
  - Sesión creada por error
  - No necesitas registro histórico

**Recomendación:** Usar "Cancelar" por defecto. "Eliminar" solo para casos excepcionales.

### 0.5 Lógica de Conteo: Backend vs Frontend

Esta distinción es **CRÍTICA** para evitar confusión:

| Contexto | Objetivo | Fórmula | Explicación |
|----------|----------|---------|-------------|
| **Backend / Gestión** | Validar si hay cupo para crear nueva sesión | `count(Asistidas + Pendientes)` | Una sesión "Pendiente" ya reservó un slot. Si el paquete es de 5 y hay 3 asistidas + 2 pendientes, está LLENO. |
| **Frontend / Visualización** | Mostrar progreso de consumo al cliente | `count(Asistidas)` | Una sesión pendiente es un evento futuro, no un consumo realizado. Si hay 3 asistidas y 2 pendientes, mostrar "3 de 5 Completadas". |
<!-- | **Analytics / Reportes** | Métricas de uso y cancelación | `count(Canceladas)` | Para calcular tasa de cancelación, no-shows, etc. | --> ESTO NO SE IMPLEMENTARÁ YA QUE YA HAY SECCIÓN DE REPORTES

**Archivos afectados:**
- `create-session.ts`: Usa lógica **Backend**
- `client-summary.tsx`: Usa lógica **Frontend**
- `get-dashboard-data.ts`: Usa ambas según el contexto

---

Como se definió previamente, esta acción es **atómica y exclusiva** para cambiar el estado a "Asistida".

- **Comportamiento**:
  - Input: `sessionId`.
  - Acción DB: `UPDATE session SET status = 'Asistida' WHERE id = ...`
  - No toca fechas ni otros campos (el botón "Editar" se mantiene para correcciones completas).
- **Validación de Negocio**:
  - Idealmente, al marcar asistencia, se verifica si era la última sesión del paquete para tal vez desencadenar una alerta de "Paquete Terminado".

## 2. Regla de Negocio: "Solo una Sesión Pendiente"
Para evitar un calendario caos, se recomienda tener solo una cita futura a la vez, pero se permite flexibilidad si el usuario lo confirma explícitamente.

- **Propuesta**: Detectar si ya existe una sesión `Pendiente` y advertir al usuario, pero permitir la creación si se desea.
- **Implementación (Soft Block)**:
  1.  **Server Action**: Recibe un flag opcional `force: boolean`.
  2.  **Validación**:
      - Si `force` es `false` y ya existe una pendiente: Retorna `result.warning` con el mensaje *"Ya existe una sesión pendiente el [Fecha]. ¿Deseas crear otra?"*.
      - Si `force` es `true`: Omite la comprobación y crea la sesión.
- **UI (Dialog)**:
  - Al recibir `warning`, muestra un `ConfirmDialog` al usuario.
  - Si el usuario acepta, vuelve a llamar a la acción con `force: true`.
- **Beneficio**: Flexibilidad controlada para casos reales donde un cliente agenda múltiples citas de golpe.

### 2.1 Distinción de Contexto en el Conteo de Sesiones (⚠️ CRÍTICO)
Es vital distinguir cómo se cuentan las sesiones dependiendo del objetivo:

| Contexto | Objetivo | Fórmula | Explicación |
| :--- | :--- | :--- | :--- |
| **Backend / Gestión** | Validar si hay "cupo" para crear nueva sesión (Overbooking). | `Asistidas + Pendientes` | Una sesión programada (Pendiente) ya "ha reservado" un slot del paquete. Si el paquete es de 5 y hay 3 asistidas + 2 pendientes, está TÉCNICAMENTE LLENO. |
| **Frontend / Visualización** | Mostrar progreso de consumo al cliente. | `Solo Asistidas` | Una sesión pendiente es un evento futuro, no un consumo realizado. Si hay 3 asistidas y 2 pendientes, el cliente debe ver "3 de 5 Completadas", no 5 de 5. |

**Implicación**:
- `create-session.ts`: Usa la lógica **Backend** (Cuenta pendientes).
- `client-summary.tsx`: Usa la lógica **Frontend** (Ignora pendientes para el cálculo de "Completadas").

## 3. Redefiniendo "Cancelada" y "Reagendar"
El problema actual es que "Cancelada" consume una sesión del paquete pero no aporta valor si el cliente simplemente no pudo ir y quiere moverla.

### Análisis del Problema
- Si un cliente tiene 10 sesiones y cancela 1, le quedan 9. ¿Es justo?
  - **Política Estricta**: Sí, perdió la sesión por no avisar. (El modelo actual soporta esto).
  - **Política Flexible**: No, solo se mueve de día. (El modelo actual obliga a 'Editar' la fecha, perdiendo el rastro de que hubo un cambio).

### Nueva Funcionalidad: "Reagendar" (Reschedule)
En lugar de "Cancelar" y crear otra, o "Editar" la fecha sigilosamente, introducimos la acción explícita **Reagendar**.

- **Acción UI**: Botón "Reagendar" en el dropdown de sesiones pendientes.
- **Flujo**:
  1.  Abre un mini-dialog (o usa el de editar simplificado) pidiendo **solo** la nueva Fecha y Hora.
  2.  **Opción A (Simple - Recomendada)**: Actualiza la fecha de la sesión existente. Mantiene el ID. Es técnicamente un "Update Date", pero semánticamente es "Mover Cita".

### ¿Qué hacer con el estado "Cancelada"?
Bajo la nueva política flexible, "Cancelada" funciona como un **registro histórico sin costo**.

- **Definición**: Una sesión "Cancelada" es un registro de que hubo una intención de asistencia que no se concretó, pero **NO se cobra** ni se resta del paquete.
- **Regla de Conteo**: `Sesiones Totales Usadas = Pendientes + Asistidas`. (Las `Canceladas` se ignoran para el límite del paquete).
- **Caso de Uso**: El cliente avisa que no vendrá, o no se presenta, y se decide guardar el registro de "ese día falló" pero sin quitarle la oportunidad de tomar la sesión otro día.

### Propuesta de Cambios en UI (Sessions List)
Dropdown de Acciones para una sesión `Pendiente`:
1.  ✅ **Marcar Asistencia** (Acción rápida, sin modal).
2.  📅 **Reagendar** (Mueve la fecha de la sesión actual).
3.  🚫 **Cancelar Cita** (Cambia estatus a "Cancelada").
    - **Nota**: Al cancelar, el sistema libera el "cupo" del paquete, permitiendo crear una nueva sesión `Pendiente` en el futuro.
4.  ✏️ **Editar Detalles** (Corregir datos).

## 📝 Plan de Acción Actualizado

1.  **Refinar "Marcar Asistencia"**: Implementar server action simple.
2.  **Validación "Unica Pendiente"**: Añadir check en `create-session` para que un cliente solo tenga 1 pendiente a la vez.
3.  **Lógica de Conteo en `create-session`**: Modificar la validación de límite de paquete para que **ignore las canceladas** (`currentSessionsCount` debe filtrar `status !== 'Cancelada'`).
4.  **Botón "Reagendar"**: Implementar acción rápida de cambio de fecha.
