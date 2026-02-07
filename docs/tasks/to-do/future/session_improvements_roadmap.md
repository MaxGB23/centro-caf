# 🚀 Roadmap: Mejoras al Sistema de Gestión de Sesiones (REVISADO)

Este documento desglosa las tareas necesarias para implementar las mejoras estratégicas al sistema de sesiones documentadas en `session_management_strategy.md`.

**⚠️ IMPORTANTE:** Este roadmap ha sido revisado para corregir dependencias críticas y prevenir trabajo duplicado.

---

## 📋 Tarea 0: Definir Estados de Sesión (PREREQUISITO)

**Objetivo**: Establecer la semántica clara de cada estado antes de implementar lógica de negocio.

### Definición de Estados
- [x] Documentar formalmente cada estado en `session_management_strategy.md`:
  ```typescript
  enum SessionStatus {
    Pendiente,    // Agendada, no ha ocurrido aún pero si cuenta para el total de sesiones max del paquete
    Asistida,     // Completada exitosamente (consume crédito)
    Cancelada,    // Cancelada a tiempo (NO consume crédito)
    // Futuro: NoShow? (No vino, consume crédito con penalización)
  }
  ```
- [x] Definir **invariantes del sistema**:
  ```typescript
  // Invariante 1: totalSessions >= (asistidas + pendientes)
  // Invariante 2: sessionsRemaining = totalSessions - (asistidas + pendientes)
  // Invariante 3: canceladas NO cuentan para cupo
  ```
- [x] Crear diagrama de transiciones de estado válidas
- [x] Documentar diferencia entre "Cancelada" vs "Eliminar sesión"

### Validación con Cliente
- [x] Confirmar con cliente que "Cancelada" NO consume crédito
  - **Documento:** `task0_client_validation.md`
  - **Estado:** ✅ APROBADO por MAXGB (2026-02-06)
- [x] Confirmar que no se necesita estado "NoShow" (por ahora)
  - **Decisión:** No se implementará por ahora
- [x] Aprobar plan de migración de datos históricos
  - **Decisión:** Proceder con Opción A (Cancelada_Legacy)
  
**📝 Nota:** Analytics/Reportes de canceladas NO se implementarán en esta fase ya que existe una sección dedicada de reportes.

---

## 📋 Tarea 1: Redefinir "Cancelada" - No Consumir Crédito

**⚠️ PRIORIDAD CRÍTICA - DEBE HACERSE PRIMERO**

**Objetivo**: Cambiar la semántica de "Cancelada" para que NO consuma un crédito del paquete.

**Razón de Prioridad:** Esta tarea define la lógica base del sistema. Hacerla después implicaría reescribir Tarea 2.

### Análisis de Impacto
- [x] Auditoría de datos existentes:
  - [x] Query: `SELECT COUNT(*) FROM sessions WHERE status = 'Cancelada'`
  - [x] Identificar paquetes activos afectados
  - [x] Calcular impacto en `sessionsRemaining` si se liberan créditos
- [x] Definir estrategia de migración:
  - [x] **Opción A:** Convertir canceladas antiguas a estado "Cancelada_Legacy" (sin liberar créditos)
  - [x] **Opción B:** Liberar créditos retroactivamente (puede causar confusión)
  - [x] **Recomendación:** Se eligió Opción B (Retroactiva) por simplicidad y beneficio al cliente

### Backend - Lógica de Conteo
- [x] Modificar `create-session.ts`:
  - [x] **CAMBIO CRÍTICO**: Nueva fórmula de validación de cupo
  - [x] Antes: `count(Asistidas + Pendientes + Canceladas) >= totalSessions`
  - [x] Después: `count(Asistidas + Pendientes) >= totalSessions`
  - [x] Actualizar mensaje de error `MAX_SESSIONS_REACHED`
  - [x] Agregar comentario explicativo en código
  
- [x] Modificar `update-session.ts` (Full Edit):
  - [x] Verificar cupo solo si se cambia de `Cancelada` a `Pendiente/Asistida`
  - [x] Validar restauración de sesión cancelada

- [x] Crear helper centralizado `getPackageSessionCounts(packageId)`:
  ```typescript
  {
    totalSessions: number;
    completed: number;    // Solo Asistidas
    pending: number;
    cancelled: number;   // Para analytics
    used: number;        // Asistida + Pendiente
    available: number;   // Total - Used
  }
  ```
  - [x] Documentar cada campo con JSDoc
  - [x] Usar en todas las queries de validación

### Queries - Ajuste de Cálculos
- [x] Modificar `get-client-info-data.ts`:
  - [x] Retornar `completedSessions` y `availableSlots`
  - [x] Nueva fórmula: `totalSessions - count(Asistida + Pendiente)`
  
- [x] Auditar TODAS las queries que usen `sessionsRemaining`:
  - [x] `get-client-info-data.ts`
  - [x] Verificar que ninguna cuente "Canceladas" para cupo

### Frontend - UI y Mensajes
  - [x] Cancelar sesión NO reduce `sessionsRemaining` (ahora `availableSlots`)
  - [x] Verificar que `availableSlots` se mantenga igual
  
- [x] Test de integración:
  - [x] Escenario: Paquete de 5 sesiones
    - 2 Asistidas, 1 Pendiente, 1 Cancelada
  - [x] Debe permitir crear 2 sesiones más (5 - 3 = 2)
  - [x] Frontend debe mostrar "2 de 5 Completadas"
  
- [x] Test de regresión:
  - [x] Eliminar sesión SÍ debe liberar cupo
  - [x] Marcar "Asistida" SÍ debe reducir cupo

### Migración de Datos
- [x] Estrategia adoptada: Retroactiva
  - [x] No se requiere script de migración complejo
  - [x] Las sesiones canceladas antiguas liberan cupo automáticamente
  - [x] Beneficio para el cliente (Policy approved)
  
### Documentación
- [x] Actualizar `session_management_strategy.md` con nueva semántica
- [x] Agregar nota en `implement_quick_attendance_action.md`
- [x] Documentar en changelog/release notes
- [x] Actualizar FAQ/ayuda de usuario

---

## 📋 Tarea 2: Distinción de Contexto en Conteo de Sesiones

**⚠️ DEBE HACERSE DESPUÉS DE TAREA 1**

**Objetivo**: Separar la lógica de conteo entre Backend (gestión de cupo) y Frontend (visualización de progreso).

**Nota:** Con Tarea 1 completada, esta tarea es principalmente de refactoring y clarificación.

### Backend - Validación de Cupo
- [x] Auditar `create-session.ts`:
  - [x] Verificar que use el helper `getPackageSessionCounts` de Tarea 1
  - [x] Confirmar que cuente solo `Asistidas + Pendientes`
  - [x] Asegurar que `MAX_SESSIONS_REACHED` se lance correctamente
  - [x] Agregar comentario explicativo sobre la distinción Backend/Frontend

### Frontend - Visualización de Progreso
- [x] Renombrar campos para claridad:
  ```typescript
  // Antes (ambiguo)
  sessionsRemaining: number;
  
  // Después (explícito)
  interface PackageProgress {
    totalSessions: number;
    completedSessions: number;  // Solo Asistidas (para UI)
    availableSlots: number;     // Para crear nuevas (Backend)
    pendingSessions: number;
    cancelledSessions: number;  // Solo para analytics
  }
  ```

- [x] Modificar `get-client-info-data.ts`:
  - [x] Usar nomenclatura clara: `completedSessions` vs `availableSlots`
  - [x] Agregar JSDoc explicando diferencia
  - [x] Mantener compatibilidad con código existente (alias)

- [x] Actualizar `ClientSummaryProps` y componentes:
  - [x] Usar `completedSessions` para "X de Y Completadas"
  - [x] Usar `availableSlots` para validaciones de creación
  - [x] Agregar comentarios en código explicando contexto

### Testing
- [x] Test de integración (mismo que Tarea 1):
  - [x] Paquete de 5: 2 Asistidas, 1 Pendiente, 1 Cancelada
  - [x] Backend rechaza crear 3+ sesiones (cupo lleno)
  - [x] Frontend muestra "2 de 5 Completadas"

### Documentación
- [x] Agregar tabla de referencia en `session_management_strategy.md`:
  - **Nota:** Tabla agregada en Sección 0.5 (Lógica de Conteo)
  - [x] Backend (`availableSlots`)
  - [x] Frontend (`completedSessions`)
  - [x] Analytics (`cancelledSessions`) - (Omitido por decisión de usuario)

- [x] Documentar en JSDoc de funciones relevantes
  - [x] `getPackageSessionCounts`
  - [x] `get-client-info-data.ts`

---

## 📋 Tarea 3: Implementar Regla "Solo una Sesión Pendiente"

**Objetivo**: Prevenir múltiples sesiones pendientes simultáneas mediante validación soft.

### Backend
- [ ] Modificar `create-session.ts`:
  - [ ] Agregar query para verificar sesiones pendientes **a nivel de cliente** (no solo paquete)
  - [ ] Agregar parámetro opcional `force: boolean` al schema
  - [ ] Si `force === false` y existe pendiente:
    - [ ] Retornar `ActionResult` con campo `warning`:
      ```typescript
      {
        success: false,
        warning: {
          code: "PENDING_SESSION_EXISTS",
          message: "Ya tienes una cita pendiente",
          data: { existingSessionDate: Date, existingSessionId: string }
        }
      }
      ```
  - [ ] Si `force === true`: Crear normalmente + log de auditoría
  - [ ] Agregar timestamp check para prevenir race conditions

- [ ] Agregar logging/auditoría:
  - [ ] Registrar cuando se usa `force: true`
  - [ ] Incluir userId, timestamp, razón (si se proporciona)

### Frontend
- [ ] Crear `ConfirmPendingSessionDialog.tsx`:
  - [ ] Mensaje mejorado: 
    > "Ya tienes una cita pendiente el **[Fecha]** a las **[Hora]**.  
    > Crear otra podría generar confusión en tu agenda.  
    > ¿Estás seguro de que deseas continuar?"
  - [ ] Botones: "Cancelar" (default) y "Crear de todas formas" (destructive)
  - [ ] Mostrar link a la sesión existente (opcional)

- [ ] Modificar `CreateSessionDialog.tsx`:
  - [ ] Detectar `result.warning?.code === "PENDING_SESSION_EXISTS"`
  - [ ] Abrir `ConfirmPendingSessionDialog`
  - [ ] Si usuario confirma, reintentar con `force: true`
  - [ ] Mantener datos del formulario durante el flujo

- [ ] Actualizar tipos en `@/types`:
  - [ ] Agregar campo `warning` a `ActionResult`:
    ```typescript
    interface ActionResult<T> {
      success: boolean;
      data?: T;
      error?: string;
      code?: string;
      warning?: {
        code: string;
        message: string;
        data?: any;
      };
    }
    ```

### Testing
- [ ] Test unitario: Validación de pendientes
  - [ ] Cliente sin pendientes: Crear normalmente
  - [ ] Cliente con pendiente + `force: false`: Retornar warning
  - [ ] Cliente con pendiente + `force: true`: Crear + log
  
- [ ] Test de concurrencia:
  - [ ] Dos requests simultáneos con `force: true`
  - [ ] Verificar que ambos se creen (o uno falle con error claro)

### Documentación
- [ ] Actualizar `session_management_strategy.md` con flujo implementado
- [ ] Agregar diagrama de flujo en comentarios del código
- [ ] Documentar en guía de usuario

---

## 🎯 Priorización CORREGIDA

**ORDEN DE IMPLEMENTACIÓN (CRÍTICO):**

1. **Tarea 0** (PREREQUISITO) - Definir Estados
   - Duración: 1-2 días
   - Bloqueante para todo lo demás

2. **Tarea 1** (CRÍTICO) - Redefinir "Cancelada"
   - Duración: 3-5 días
   - Incluye migración de datos
   - **DEBE hacerse antes de Tarea 2**

3. **Tarea 2** (ALTO) - Distinción de Contexto
   - Duración: 2-3 días
   - Depende de Tarea 1
   - Principalmente refactoring

4. **Tarea 3** (MEDIO) - Regla "Solo una Pendiente"
   - Duración: 2-3 días
   - Independiente, puede hacerse en paralelo con Tarea 2

**Total estimado: 8-13 días de desarrollo**

---

## ⚠️ Riesgos y Mitigaciones

### Riesgo 1: Migración de Datos Falla
- **Probabilidad:** Media
- **Impacto:** Alto
- **Mitigación:**
  - Backup completo antes de migración
  - Script de rollback testeado
  - Ejecutar en staging primero
  - Monitoreo activo durante 24h post-migración

### Riesgo 2: Race Conditions en Creación de Sesiones
- **Probabilidad:** Baja
- **Impacto:** Medio
- **Mitigación:**
  - Usar transactions en `create-session.ts`
  - Agregar unique constraint a nivel de DB (si aplica)
  - Logging exhaustivo para debugging

### Riesgo 3: Performance con Muchas Sesiones
- **Probabilidad:** Media (clientes con 100+ sesiones)
- **Impacto:** Medio
- **Mitigación:**
  - Agregar índices en columna `status`
  - Cachear resultados de `getPackageSessionCounts`
  - Considerar paginación en queries

### Riesgo 4: Confusión de Usuarios con Cambio de Comportamiento
- **Probabilidad:** Alta
- **Impacto:** Bajo
- **Mitigación:**
  - Comunicación clara (email, notificación in-app)
  - Actualizar FAQ y documentación de ayuda
  - Considerar feature flag para rollout gradual
  - Tooltip explicativo en botón "Cancelar"

---

## 📊 Validación Post-Implementación

### Queries de Integridad (Ejecutar después de cada tarea)

```sql
-- 1. Verificar que ningún paquete tenga cupo negativo
SELECT id, totalSessions, sessionsRemaining
FROM packages
WHERE sessionsRemaining < 0;

-- 2. Verificar que ningún paquete exceda su límite
SELECT p.id, p.totalSessions, 
       COUNT(s.id) FILTER (WHERE s.status IN ('Asistida', 'Pendiente')) as used_slots
FROM packages p
LEFT JOIN sessions s ON s.packageId = p.id
GROUP BY p.id
HAVING COUNT(s.id) FILTER (WHERE s.status IN ('Asistida', 'Pendiente')) > p.totalSessions;

-- 3. Verificar consistencia de sessionsRemaining
SELECT p.id, p.totalSessions, p.sessionsRemaining,
       COUNT(s.id) FILTER (WHERE s.status IN ('Asistida', 'Pendiente')) as calculated_used,
       p.totalSessions - COUNT(s.id) FILTER (WHERE s.status IN ('Asistida', 'Pendiente')) as calculated_remaining
FROM packages p
LEFT JOIN sessions s ON s.packageId = p.id
GROUP BY p.id
HAVING p.sessionsRemaining != (p.totalSessions - COUNT(s.id) FILTER (WHERE s.status IN ('Asistida', 'Pendiente')));
```

### Métricas de Éxito

- [ ] 0 errores de integridad en queries de validación
- [ ] Tiempo de respuesta de `create-session` < 500ms (p95)
- [ ] 0 quejas de usuarios sobre créditos incorrectos
- [ ] Reducción de 50%+ en sesiones "Canceladas" (si se usa correctamente)

---

## 🔄 Plan de Rollback

En caso de problemas críticos en producción:

1. **Rollback de Código:**
   - Revertir deploy a versión anterior
   - Tiempo estimado: 5-10 minutos

2. **Rollback de Datos (Tarea 1):**
   - Ejecutar script de reversión de migración
   - Restaurar backup de tablas `sessions` y `packages`
   - Tiempo estimado: 15-30 minutos

3. **Comunicación:**
   - Notificar a usuarios afectados
   - Explicar situación y timeline de resolución

---

## 📝 Notas Finales

- **Feature Flags:** Considerar usar feature flags para Tarea 1 (cambio de comportamiento crítico)
- **Monitoreo:** Configurar alertas para queries de integridad
- **Documentación:** Mantener changelog actualizado con cada cambio
- **Testing:** Todas las tareas requieren testing exhaustivo antes de merge a main
- **Code Review:** Cambios críticos (Tarea 1) requieren review de al menos 2 desarrolladores
