# ⚡ Tarea: Implementar Acción Rápida "Marcar Asistencia/Cancelación"

**Objetivo:** Agilizar el flujo de trabajo diario permitiendo marcar sesiones como "Asistidas" o "Canceladas" con un solo clic, sin formularios intermedios.
 
## 🚩 Problema Actual
- Para marcar asistencia hoy, el usuario debe abrir "Editar Sesión", cambiar el dropdown a "Asistida" y guardar. Es lento.
- En el "Resumen del Cliente" (`client-summary.tsx`), no hay una forma obvia de confirmar la asistencia de la sesión actual hoy.
- **Falta de opción de Cancelación Rápida**: A veces el paciente avisa que no vendrá y se debe marcar como cancelada rápidamente.

## 🎯 Solución Propuesta

### 1. Nueva Server Action Unificada
Crear `mark-session-status.ts` (o `update-session-status.ts`) en `modules/sessions/actions`.
- **Input**: `sessionId` (string), `status` ("Asistida" | "Cancelada"), `date` (Date, opcional, default `now`).
- **Qué hace**:
  - Actualiza `status` al valor enviado.
  - Fija la hora (si es que no tenía o para confirmar la hora real).
  - Revalida el path.
- **Ventaja**: Atómico, seguro y reutilizable para ambos casos.

### 2. UI: Client Summary (Botones Principales)
En `client-summary.tsx`, si la **próxima sesión** es hoy (o pasada) y está pendiente:
- Mostrar botones de acción rápida:
  - ✅ **"Asistida"** (Primary/Green)
  - 🚫 **"Cancelada"** (Ghost/Destructive variant, quizás más pequeño o secundario)

### 3. UI: Historial de Sesiones (Lista)
En `sessions-list.tsx` (Dropdown de acciones):
- Añadir opciones **"Marcar Asistida"** y **"Marcar Cancelada"** solo si el estatus es "Pendiente".

## 📝 Nota sobre `sessionNumber` y Cancelaciones
El usuario reportó inquietud sobre si las sesiones canceladas afectan la numeración (`sessionNumber` autoincremental).

**Comportamiento Definido:**
- El sistema cuenta **todas** las sesiones creadas (Asistidas + Canceladas + Pendientes) para calcular el `sessionNumber` y el límite del paquete.
- **¿Por qué?**: Una sesión "Cancelada" (en este contexto de acción rápida) implica que el espacio se reservó y se "quemó" (No Show o cancelación tardía). Por tanto, consume un crédito del paquete.
- **Ejemplo**: Si un paquete de 10 sesiones tiene la sesión #5 cancelada, la siguiente sesión creada será la #6. Esto es correcto para auditoría y control de créditos.
- **Aclaración UI**: Si el usuario cancela porque quiere *reagendar* (sin penalización), no debería usar "Marcar Cancelada". Debería usar la opción "Editar" > Cambiar Fecha, o "Eliminar" si fue error. La opción "Cancelada" es para **finalizar** esa sesión como no asistida pero consumida.

## � Mejoras Futuras Relacionadas

Para una gestión más robusta de sesiones, consulta [`session_management_strategy.md`](./session_management_strategy.md) que documenta:

1. **Regla "Solo una Sesión Pendiente"**: Implementar validación soft (con confirmación) para evitar múltiples sesiones pendientes simultáneas.
   
2. **Distinción de Contexto en Conteo de Sesiones** (⚠️ CRÍTICO):
   - **Backend/Gestión**: Cuenta `Asistidas + Pendientes` para validar cupo (evitar overbooking).
   - **Frontend/Visualización**: Muestra solo `Asistidas` para progreso del cliente.
   - **Implicación**: `create-session.ts` usa lógica Backend, `client-summary.tsx` usa lógica Frontend.

3. **Redefinir "Cancelada" vs "Reagendar"**: 
   - Actualmente "Cancelada" consume crédito (No Show/Penalización).
   - Futuro: Hacer que "Cancelada" no cuente como crédito, sin la opcion de reagendar.

Estas mejoras no bloquean la implementación actual de acciones rápidas, pero son importantes para la evolución del sistema.

## �📝 Plan de Implementación

### Fase 1: Backend
- [x] Crear action `updateSessionStatus(sessionId, status)`.
  - Debe validar permisos (Editor/Admin).
  - Debe validar que el status sea válido.

### Fase 2: Componentes UI
- [x] **Acción en Dropdown (`sessions-list.tsx`)**:
  - Añadir items al menú: "Marcar Asistida" y "Marcar Cancelada".
  - Iconos sugeridos: `CheckCircle` (Asistida), `XCircle` (Cancelada).
- [x] **Botones en Summary (`client-summary.tsx`)**:
  - Implementar lógica para mostrar acciones rápidas si `nextSession` es eligible.
  - Usar `useTransition` para feedback optimista.

### 🔍 Nota Técnica sobre Datos
Actualmente `client.activePackage` tiene `nextSessionDate` pero no parece exponer explícitamente el `nextSessionId` o `nextSessionStatus`.
- **Requisito previo**: Verificar si `activePackage` en el DTO incluye el ID de esa próxima sesión. Si no, ajustar la query en `get-client-active-package` (o similar) para traer ese ID.
- *Si no tenemos el ID*, el botón en el Summary es más complejo.
- *Alternativa*: Empezar solo con la lista de sesiones (`sessions-list.tsx`) donde SI tenemos el ID.

## ✅ Definition of Done
- Admin puede marcar asistencia o cancelación desde el listado con 2 clicks.
- Los números de sesión se mantienen consistentes (incrementales).
- Feedback inmediato (Toast "Sesión marcada como X").
