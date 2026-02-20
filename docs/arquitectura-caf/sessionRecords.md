# Registro de Sesiones

Este documento detalla los mecanismos disponibles en el proyecto para registrar, gestionar y confirmar sesiones de clientes, así como la lógica de negocio asociada.

## 1. Nueva Sesión (Creación Directa)

La forma principal de registrar una asistencia es a través de la tarjeta de **Resumen del Cliente**. Este flujo permite crear un *nuevo* registro de sesión asociado al paquete activo.

- **Ubicación UI**: `src/modules/clients/components/details/client-summary.tsx`
- **Componente**: `CreateSessionDialog`
- **Server Action**: `createSession`

### Flujo de Interacción
1. El usuario hace clic en el botón **"Sesión"** dentro del `@/modules/clients/components/details/client-summary.tsx`.
2. Se abre el diálogo de creación (`CreateSessionDialog`).
3. El usuario selecciona **Fecha**, **Hora** y **Estatus** (por defecto *Asistida*, o *Pendiente*).
4. Al confirmar, se invoca la server action `createSession`.

### Lógica de Negocio y Validaciones
- **Paquete Activo**: Requiere que el cliente tenga un paquete activo vigente.
- **Cupo Disponible**: El botón se deshabilita si `availableSlots <= 0`.
  - El cálculo de cupos (`calculateUsedSlots`) suma sesiones *Asistidas* + *Pendientes*.
  - Las sesiones *Canceladas* **no** consumen cupo.
- **Sesiones Consumidas**: Para el historial y conteo de progreso del cliente, existe una lógica diferenciada (`calculateSessionsCompleted`) que **solo** cuenta las sesiones *Asistidas*.
  - Las sesiones *Pendientes* reservan cupo pero no cuentan como completadas/consumidas hasta que se marca la asistencia.
- **Sesión Pendiente Existente**: Si se intenta crear una sesión *Pendiente*, el sistema verifica si ya existe otra sesión *Pendiente* futura.
  - Esto previene duplicar agendamientos accidentales.
  - Si existe, se muestra el diálogo `ConfirmPendingSessionDialog` con los detalles de la cita existente.
  - El usuario puede **forzar** la creación confirmando en este diálogo.
- **Límite de Paquete**: Se valida en backend que `currentUsedSlots < maxSessions` definidos en el tipo de paquete.


## 2. Gestión Rápida (Próxima Sesión)

Para facilitar la operación diaria, el componente de resumen muestra la **Próxima Sesión** programada y permite gestionarla directamente sin buscar en la tabla.

- **Ubicación UI**: `src/modules/clients/components/details/next-session-display.tsx`
- **Renderizado en**: `ClientSummary`

### Acciones Directas
Si existe una `nextSessionId` válida:
1. **Marcar Asistida (Check)**: Visible si la fecha es **hoy o pasada**. Permite registrar asistencia con un solo clic.
2. **Cancelar (X)**: Visible siempre para sesiones pendientes. Permite cancelar rápidamente.

---

## 3. Gestión de Sesiones (Tabla de Historial)

En la tabla que lista el historial de sesiones del cliente, cada fila representa un registro de sesión existente. Desde aquí se gestiona el ciclo de vida de una sesión ya creada.

- **Ubicación UI**: `src/modules/sessions/components/tables/sessions-table.tsx`
- **Componente de Acciones**: `SessionActions` (en cada fila)
- **Server Actions**: `updateSessionStatus`, `updateSession`, `deleteSession`

### Acciones Disponibles por Fila
Desde el menú de acciones (botón de tres puntos `...`) en cada fila de la tabla:

#### A. Confirmar Asistencia ("Marcar Asistida")
Cambia el estado de una sesión *Pendiente* a *Asistida*.
- **Uso Común**: Cuando el cliente llega a su cita programada.
- **Efecto**: Confirma el consumo del cupo de manera permanente.
- **Acción**: `updateStatus(id, "Asistida")`.

#### B. Cancelar Sesión ("Cancelar")
Cambia el estado a *Cancelada*.
- **Uso Común**: El cliente avisa que no podrá asistir.
- **Efecto**: **Libera el cupo** en el paquete para ser reagendado.
- **Acción**: `updateStatus(id, "Cancelada")`.

#### C. Editar Sesión ("Editar sesión")
Abre el diálogo `EditSessionDialog` para modificar detalles puntuales.
- **Campos Editables**: Fecha, Hora, Estatus.
- **Uso Común**: Corregir errores de dedo o reagendar una cita específica.

#### D. Eliminar Sesión ("Eliminar sesión")
Elimina físicamente el registro de la base de datos.
- **Advertencia**: Acción destructiva. Generalmente es preferible *Cancelar* para mantener el historial, pero *Eliminar* es útil para errores de registro duplicado.

---

## Resumen de Estados

| Estado | Descripción | Consúm e Cupo |
| :--- | :--- | :---: |
| **Pendiente** | Sesión programada a futuro. | ✅ Sí (Reserva) |
| **Asistida** | Sesión completada exitosamente. | ✅ Sí (Confirmado) |
| **Cancelada** | Cita anulada, no cuenta para el total del paquete. | ❌ No |

## Consideraciones Técnicas

- **Optimistic Updates**: La UI utiliza `useSessionStatus` para reflejar cambios de estado inmediatamente en la tabla mientras se procesa la solicitud en el servidor.
- **Revalidación**: Al crear o modificar una sesión, se revalida el path `/dashboard/cliente/[id]`, actualizando tanto el resumen del paquete (cupos restantes) como la tabla de historial simultáneamente.
