# ⚡ Tarea: Implementar Acción Rápida "Marcar Asistencia"

**Objetivo:** Agilizar el flujo de trabajo diario permitiendo marcar sesiones como "Asistidas" con un solo clic, sin formularios intermedios.

## 🚩 Problema Actual
- Para marcar asistencia hoy, el usuario debe abrir "Editar Sesión", cambiar el dropdown a "Asistida" y guardar. Es lento.
- En el "Resumen del Cliente" (`client-summary.tsx`), no hay una forma obvia de confirmar la asistencia de la sesión actual hoy.

## 🎯 Solución Propuesta

### 1. Nueva Server Action Especializada
Crear `mark-session-attendance.ts` en `modules/sessions/actions`.
- **Input**: `sessionId` (string), `attendedAt` (Date, opcional, default `now`).
- **Qué hace**:
  - Actualiza `status` a "Asistida".
  - Fija la hora (si es que no tenía o para confirmar la hora real).
  - Revalida el path.
- **Ventaja**: Atómico, seguro y rápido.

### 2. UI: Client Summary (Botón Principal)
En `client-summary.tsx`, si la **próxima sesión** es hoy (o pasada) y está pendiente:
- Reemplazar (o complementar) el texto informativo con un botón llamativo: **"Marcar asistencia hoy"**.

### 3. UI: Historial de Sesiones (Lista)
En `sessions-list.tsx` (Dropdown de acciones):
- Añadir opción **"Marcar asistencia"** solo si el estatus es "Pendiente".
- Icono sugerido: `CheckCircle` o `UserCheck`.

## 📝 Plan de Implementación

### Fase 1: Backend
- [ ] Crear action `markSessionAttendance(sessionId)`.

### Fase 2: Componentes UI
- [ ] **Acción en Dropdown (`sessions-list.tsx`)**:
  - Añadir el item al menú.
  - Conectar con la server action (usar `useTransition` para feedback visual o un toast simple).
- [ ] **Botón Prominente (`client-summary.tsx`)**:
  - Lógica condicional: Mostrar botón si `nextSessionDate` es <= Hoy & Estatus != Asistida. (Nota: Revisar si tenemos el dato del estatus de la *próxima* sesión en activePackage, puede que necesitemos exponerlo).

### 🔍 Nota Técnica sobre Datos
Actualmente `client.activePackage` tiene `nextSessionDate` pero no parece exponer explícitamente el `nextSessionId` o `nextSessionStatus`.
- **Requisito previo**: Verificar si `activePackage` en el DTO incluye el ID de esa próxima sesión. Si no, ajustar la query en `get-client-active-package` (o similar) para traer ese ID.
- *Si no tenemos el ID*, el botón en el Summary es más complejo.
- *Alternativa*: Empezar solo con la lista de sesiones (`sessions-list.tsx`) donde SI tenemos el ID.

## ✅ Definition of Done
- Admin puede marcar asistencia desde el listado con 2 clicks.
- Feedback inmediato (Toast "Asistencia registrada").
- No requiere abrir modal.
