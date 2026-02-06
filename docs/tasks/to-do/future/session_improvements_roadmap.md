# 🚀 Roadmap: Mejoras al Sistema de Gestión de Sesiones

Este documento desglosa las tareas necesarias para implementar las mejoras estratégicas al sistema de sesiones documentadas en `session_management_strategy.md`.

---

## 📋 Tarea 1: Implementar Regla "Solo una Sesión Pendiente"

**Objetivo**: Prevenir múltiples sesiones pendientes simultáneas mediante validación soft (con confirmación del usuario).

### Backend
- [ ] Modificar `create-session.ts`:
  - [ ] Agregar query para verificar si existe una sesión con `status: "Pendiente"` para el mismo paquete
  - [ ] Agregar parámetro opcional `force: boolean` al schema `createSessionSchema`
  - [ ] Si `force === false` y existe sesión pendiente:
    - [ ] Retornar `ActionResult` con `warning` (nuevo campo) conteniendo fecha de la sesión existente
  - [ ] Si `force === true`: Omitir validación y crear sesión normalmente
  - [ ] Agregar test unitario para ambos casos

### Frontend
- [ ] Crear `ConfirmPendingSessionDialog.tsx`:
  - [ ] Mostrar mensaje: "Ya existe una sesión pendiente el [Fecha]. ¿Deseas crear otra?"
  - [ ] Botones: "Cancelar" y "Crear de todas formas"
- [ ] Modificar `CreateSessionDialog.tsx`:
  - [ ] Detectar cuando `result.warning` existe
  - [ ] Abrir `ConfirmPendingSessionDialog`
  - [ ] Si usuario confirma, reintentar con `force: true`
- [ ] Actualizar tipos en `@/types` para soportar `ActionResult.warning`

### Documentación
- [ ] Actualizar `session_management_strategy.md` con implementación final
- [ ] Agregar ejemplo de flujo en comentarios del código

---

## 📋 Tarea 2: Distinción de Contexto en Conteo de Sesiones (⚠️ CRÍTICO)

**Objetivo**: Separar la lógica de conteo entre Backend (gestión de cupo) y Frontend (visualización de progreso).

### Backend - Validación de Cupo
- [ ] Auditar `create-session.ts`:
  - [ ] Verificar que la query de validación cuente `Asistidas + Pendientes + Canceladas`
  - [ ] Asegurar que `MAX_SESSIONS_REACHED` se lance correctamente
  - [ ] Agregar comentario explicativo sobre por qué se cuentan todas
- [ ] Crear helper `getPackageSessionCounts(packageId)`:
  - [ ] Retornar objeto: `{ total, asistidas, pendientes, canceladas, remaining }`
  - [ ] Documentar claramente cada campo

### Frontend - Visualización de Progreso
- [ ] Modificar `client-summary.tsx`:
  - [ ] Asegurar que "Sesiones Completadas" solo cuente `Asistidas`
  - [ ] Actualizar cálculo: `sessionsTotal - sessionsRemaining` debe reflejar solo asistidas
- [ ] Modificar query `get-client-info-data.ts`:
  - [ ] Agregar campo `completedSessions` (solo Asistidas)
  - [ ] Mantener `sessionsRemaining` para validación de cupo
  - [ ] Documentar diferencia entre ambos campos
- [ ] Actualizar tipos en `ClientSummaryProps` para claridad

### Testing
- [ ] Crear test de integración:
  - [ ] Paquete de 5 sesiones: 2 Asistidas, 1 Pendiente, 1 Cancelada
  - [ ] Backend debe rechazar crear 2 sesiones más (cupo lleno)
  - [ ] Frontend debe mostrar "2 de 5 Completadas"

### Documentación
- [ ] Agregar tabla de referencia en `session_management_strategy.md`
- [ ] Documentar en JSDoc de funciones relevantes

---

## 📋 Tarea 3: Redefinir "Cancelada" - No Consumir Crédito

**Objetivo**: Cambiar la semántica de "Cancelada" para que NO consuma un crédito del paquete (sin opción de reagendar).

### Análisis de Impacto
- [ ] Documentar casos de uso actuales de "Cancelada":
  - [ ] ¿Cuántas sesiones canceladas existen en producción?
  - [ ] ¿Cómo afecta esto a paquetes activos?
- [ ] Definir estrategia de migración de datos existentes

### Backend - Lógica de Conteo
- [ ] Modificar `create-session.ts`:
  - [ ] **CAMBIO CRÍTICO**: Excluir `Canceladas` del conteo de cupo
  - [ ] Nueva fórmula: `Asistidas + Pendientes` (sin Canceladas)
  - [ ] Actualizar validación `MAX_SESSIONS_REACHED`
- [ ] Modificar `update-session-status.ts`:
  - [ ] Al marcar como "Cancelada", verificar que no libere cupo incorrectamente
  - [ ] Agregar lógica para recalcular `sessionsRemaining` del paquete
- [ ] Crear migración de datos (si aplica):
  - [ ] Script para ajustar `sessionsRemaining` en paquetes con canceladas

### Frontend - UI y Mensajes
- [ ] Actualizar `sessions-actions.tsx`:
  - [ ] Cambiar tooltip/descripción de "Marcar Cancelada"
  - [ ] Nuevo mensaje: "Cancelar esta sesión (no consumirá crédito)"
- [ ] Actualizar `client-summary.tsx`:
  - [ ] Verificar que botón "Cancelada" tenga descripción clara
- [ ] Modificar toasts de confirmación:
  - [ ] "Sesión cancelada. No se consumió crédito del paquete."

### Queries - Ajuste de Cálculos
- [ ] Modificar `get-client-info-data.ts`:
  - [ ] Recalcular `sessionsRemaining` excluyendo canceladas
  - [ ] Fórmula: `totalSessions - (asistidas + pendientes)`
- [ ] Auditar todas las queries que calculen progreso de paquete:
  - [ ] `get-dashboard-data.ts`
  - [ ] `get-package-details.ts`
  - [ ] Cualquier reporte o analytics

### Testing
- [ ] Test unitario: Cancelar sesión no reduce `sessionsRemaining`
- [ ] Test de integración:
  - [ ] Paquete de 5: 2 Asistidas, 1 Pendiente, 1 Cancelada
  - [ ] Debe permitir crear 2 sesiones más (cupo disponible: 5 - 3 = 2)
  - [ ] Frontend debe mostrar "2 de 5 Completadas"
- [ ] Test de regresión: Verificar que eliminar sesión sí libere cupo

### Documentación
- [ ] Actualizar `session_management_strategy.md` con nueva semántica
- [ ] Agregar nota en `implement_quick_attendance_action.md`
- [ ] Documentar en changelog/release notes

### Migración (Producción)
- [ ] Crear script de migración de datos
- [ ] Comunicar cambio a usuarios (si afecta datos históricos)
- [ ] Ejecutar migración en staging primero
- [ ] Validar resultados antes de producción

---

## 🎯 Priorización Sugerida

1. **Tarea 2 (CRÍTICO)**: Distinción de Contexto - Impacta UX actual
2. **Tarea 3 (ALTO)**: Redefinir "Cancelada" - Cambio de lógica de negocio importante
3. **Tarea 1 (MEDIO)**: Regla "Solo una Pendiente" - Mejora de UX, no bloqueante

---

## ⚠️ Notas Importantes

- **Tarea 3 requiere aprobación del cliente** antes de implementar (cambio de comportamiento)
- **Tarea 2 debe completarse antes de Tarea 3** (dependencia en lógica de conteo)
- Todas las tareas requieren **testing exhaustivo** antes de merge a main
- Considerar **feature flags** para rollout gradual de Tarea 3
