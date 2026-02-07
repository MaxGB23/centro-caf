# ✅ Validación de Cliente: Definición de Estados de Sesión

**Fecha:** 2026-02-06  
**Tarea:** Tarea 0 - Definir Estados de Sesión  
**Estado:** Pendiente de Aprobación del Cliente

---

## 📋 Resumen Ejecutivo

Hemos documentado formalmente cómo funcionan los estados de las sesiones en el sistema. **Necesitamos tu aprobación** antes de implementar cambios en el código.

---

## 🎯 Definición de Estados (Propuesta)

### Estados Actuales:

| Estado | ¿Consume Crédito? | ¿Ocupa Cupo? | Cuándo se usa |
|--------|-------------------|--------------|---------------|
| **Pendiente** | ❌ No (todavía) | ✅ Sí | Cuando agendas una cita futura |
| **Asistida** | ✅ Sí | ✅ Sí | Cuando el cliente asiste a la sesión |
| **Cancelada** | ❌ **NO** | ❌ **NO** | Cuando el cliente avisa que no puede asistir |

### ⚠️ Cambio Importante: "Cancelada" NO Consume Crédito

**Comportamiento Actual (Antes):**
- Si cancelas una sesión, pierdes 1 crédito del paquete
- Ejemplo: Paquete de 10 → Cancelas 1 → Te quedan 9 sesiones disponibles

**Comportamiento Propuesto (Nuevo):**
- Si cancelas una sesión, **NO** pierdes el crédito
- Ejemplo: Paquete de 10 → Cancelas 1 → Sigues teniendo 10 sesiones disponibles
- La sesión cancelada queda registrada para historial, pero libera el cupo

---

## 🤔 Preguntas para el Cliente

Por favor, confirma las siguientes decisiones:

### 1. ¿Estás de acuerdo con que "Cancelada" NO consuma crédito?

- [x] **Sí, estoy de acuerdo** - Las cancelaciones con aviso previo no deben penalizar al cliente
- [ ] **No, prefiero que sí consuma** - Las cancelaciones deben contar como sesión usada

**Justificación de la propuesta:**
- Permite flexibilidad para clientes que avisan con tiempo
- Mantiene registro histórico de cancelaciones para analytics
- Diferencia entre "cancelar con aviso" vs "no presentarse" (futuro: estado "NoShow")

### 2. ¿Necesitas un estado adicional "NoShow" (No se presentó)?

- [ ] **Sí, lo necesito** - Para diferenciar entre cancelación avisada vs no presentarse
- [x] **No, por ahora no** - Con los 3 estados actuales es suficiente

**Si eliges "Sí":**
- "Cancelada" = Cliente avisó con tiempo (NO consume crédito)
- "NoShow" = Cliente no avisó y no vino (SÍ consume crédito)

### 3. Diferencia entre "Cancelar" y "Eliminar"

Actualmente, al dar clic derecho en una sesión, tienes dos opciones:

| Acción | Qué hace | Cuándo usarla |
|--------|----------|---------------|
| **Cancelar** | Marca la sesión como "Cancelada" (mantiene registro) | Cliente avisa que no puede asistir |
| **Eliminar** | Borra completamente la sesión de la base de datos | Error al crear, sesión duplicada |

**¿Está claro cuándo usar cada una?**

- [x] **Sí, está claro**
- [ ] **No, necesito más explicación**

---

## 📊 Ejemplo Práctico

**Escenario:** Cliente tiene un paquete de 10 sesiones

| Acción | Sesiones Usadas | Sesiones Disponibles | Notas |
|--------|-----------------|----------------------|-------|
| Inicial | 0 | 10 | Paquete nuevo |
| Agenda sesión para mañana | 0 | 9 | 1 Pendiente (ocupa cupo) |
| Asiste a la sesión | 1 | 9 | 1 Asistida |
| Agenda otra sesión | 1 | 8 | 1 Asistida + 1 Pendiente |
| **Cancela** la sesión pendiente | 1 | 9 | ✅ Cupo liberado (con propuesta nueva) |
| Agenda nueva sesión | 1 | 8 | Puede usar el cupo liberado |

**Con el sistema actual (antes):**
- Al cancelar, quedarían 8 sesiones disponibles (perdería 1 crédito)

**Con la propuesta nueva:**
- Al cancelar, siguen siendo 9 sesiones disponibles (NO pierde crédito)

---

## 🔄 Corrección de Errores

**¿Qué pasa si marco "Asistida" por error?**

No te preocupes, puedes corregirlo:

1. **Botones rápidos (1 clic):** Solo permiten marcar Pendiente → Asistida (sin reversa)
2. **Dialog "Editar Sesión":** Permite cambiar cualquier estado a cualquier otro

**Ejemplo de corrección:**
1. Marcas "Asistida" por error con el botón rápido ✅
2. Te das cuenta del error
3. Abres "Editar Sesión" (ícono de lápiz ✏️)
4. Cambias el estado de "Asistida" → "Pendiente"
5. Guardas
6. ✅ Sesión corregida, el cupo se recalcula automáticamente

**Justificación del diseño:**
- Botones rápidos: Simples pero restringidos (prevenir errores accidentales)
- Edición completa: Flexible y con confirmación (permite correcciones)

---

## ✅ Aprobación

**Por favor, marca tu decisión:**

- [x] **APROBADO** - Estoy de acuerdo con la propuesta. Proceder con implementación.
- [ ] **APROBADO CON CAMBIOS** - Estoy de acuerdo pero con las siguientes modificaciones:
  ```
  [Escribe aquí tus cambios solicitados]
  ```
- [ ] **RECHAZADO** - No estoy de acuerdo. Mantener comportamiento actual.

---

## 📝 Próximos Pasos (Después de Aprobación)

1. **Tarea 1:** Implementar cambio de lógica de "Cancelada" en el código
2. **Tarea 2:** Actualizar interfaz para mostrar correctamente sesiones completadas
3. **Tarea 3:** Agregar validación para evitar múltiples sesiones pendientes

**Tiempo estimado:** 8-13 días de desarrollo

---

**Firma del Cliente:**

Nombre: ___MAXGB________________________  
Fecha: ___2026-02-06________________________  
Firma: _____MAXGB________________________
