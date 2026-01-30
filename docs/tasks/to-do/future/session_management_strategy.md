# 🧠 Estrategia de Gestión de Sesiones: Asistencia, Cancelaciones y Reagendamiento

Este documento refina la estrategia para la gestión de sesiones, centrándose en simplificar el flujo común, prevenir errores y dar utilidad real al estado "Cancelada".

## 1. Acción Rápida: "Marcar Asistencia"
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
