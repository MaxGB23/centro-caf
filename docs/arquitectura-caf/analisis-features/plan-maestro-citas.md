# 🗺️ Plan Maestro: Sistema de Gestión de Citas y Disponibilidad

Este documento consolida la estrategia acordada para implementar la gestión de citas, sirviendo como fuente de verdad para la creación de tareas (To-Do).

## 🎯 Objetivo General
Blindar la operación contra errores de agendamiento (Double Booking) y proporcionar herramientas visuales de disponibilidad a la secretaria, **sin alterar el flujo de trabajo actual** que ya ha sido validado como eficiente.

---

## 🚀 Fases de Implementación

> ⚠️ **Las fases son secuenciales.** Cada fase depende de la anterior. No iniciar una sin haber completado y desplegado la anterior.

---

### Fase 1: Protección Invisible (Backend)

**Objetivo:** Impedir terminantemente que se creen dos sesiones activas (`Pendiente` o `Asistida`) en el mismo horario, independientemente de dónde provenga la petición.

- **Prioridad:** Crítica (Inmediata).
- **Impacto Visual:** Nulo (solo mensajes de error si hay conflicto).
- **Depende de:** Nada. Es la base de todo lo demás.

#### Tareas

- [x] Modificar `create-session.ts`: Agregar validación **antes del `INSERT`** que consulte si existe una sesión con status `Pendiente` o `Asistida` en la misma `fecha + hora`. Si existe → lanzar error bloqueante.
- [x] Modificar `update-session.ts`: Aplicar la misma validación de conflicto al editar una sesión existente, excluyendo la propia sesión del resultado (evitar falso positivo de auto-conflicto).
- [x] Definir y lanzar un error con mensaje claro para el usuario: _"Este horario ya está ocupado por otro paciente."_
- [x] Verificar que el error se propaga correctamente al toast de UI (ver `error-handling.md`).

> 🔎 **Nota técnica:** La validación es a nivel de lógica de aplicación (Server Action), **no** a nivel de constraint de base de datos. Esto es intencional y suficiente dado que todas las escrituras pasan por Server Actions. No se requiere transacción con `SELECT FOR UPDATE` a menos que se espere carga concurrente real (múltiples usuarios agendando simultáneamente), lo cual no es el caso hoy. Si eso cambia, escalar a transacción atómica.

---

### Fase 2: Visor de Disponibilidad (Frontend)

**Objetivo:** Permitir a la secretaria visualizar rápidamente los huecos libres en una vista de calendario semanal/diaria, eliminando la necesidad de "adivinar" horarios.

- **Prioridad:** Alta.
- **Depende de:** Fase 1 completada (el visor debe mostrar datos confiables).
- **Funcionalidad:** Solo lectura. Visualización de bloques ocupados vs. libres.
- **Ruta:** Nueva página `/agenda`, accesible desde el menú lateral del dashboard (mismo nivel que `/clientes`).

#### Tareas

- [x] Crear la página `app/dashboard/agenda/page.tsx`.
- [x] Crear componente `WeeklyCalendarView`: CSS Grid con filas de horas (ej. 8am–8pm) y columnas de días (Lun–Sáb).
- [x] Obtener `SessionRecords` de la semana actual desde un Server Component (fecha inicio/fin de semana como parámetro).
- [x] Renderizar bloques ocupados (color de acento) con el nombre del paciente.
- [x] Renderizar huecos vacíos (fondo neutro).
- [x] Agregar navegación semana anterior / semana siguiente.
- [x] Agregar enlace "/agenda" al menú lateral del dashboard.

---

### Fase 3: Agendamiento Rápido (Deep Linking)

**Objetivo:** Conectar el visor de agenda con el flujo de creación de sesiones existente, agilizando la captura de datos sin duplicar lógica de negocio.

- **Prioridad:** Media (Mejora de UX).
- **Depende de:** Fase 2 completada (requiere que `/agenda` y sus slots existan).

#### Tareas

- [x] Al hacer clic en un hueco libre en `/agenda`, mostrar un pequeño buscador (_"¿A quién vas a agendar?"_) — combobox de clientes.
- [x] Al seleccionar un cliente, redirigir a `/dashboard/cliente/[id]?action=new-session&date=YYYY-MM-DD&time=HH:mm`.
- [x] Modificar `ClientSummary`: Agregar `useEffect` que lea los `searchParams` al montarse y abra el modal `"Nueva Sesión"` automáticamente si `action === "new-session"`.
- [x] Modificar `CreateSessionDialog`: Aceptar props opcionales `initialDate` e `initialTime` para usarlas como `defaultValues` en `react-hook-form`.
- [x] Validar que el flujo completo no rompe el comportamiento normal cuando no hay searchParams.

> Ver especificación técnica detallada en [`fase2-agendamiento-rapido.md`](./fase2-agendamiento-rapido.md).
>
> ⚠️ **Nota sobre nomenclatura:** el archivo se llama `fase2-*` por razones históricas (numeración previa al plan actual). Su contenido corresponde a esta **Fase 3**.

---

### Fase 4: Sincronización Externa (Opcional/Futura)

**Objetivo:** Dar visibilidad móvil al terapeuta mediante un feed `.ics`.

- **Prioridad:** Baja (Opcional). No bloquea ninguna fase anterior.
- **Depende de:** Fase 1 (datos confiables en BD).
- **Mecanismo:** Generación de endpoint `.ics` para suscripción en Google Calendar (One-Way Sync, solo lectura desde el exterior).

---

## 📚 Referencias y Contexto (Lectura Obligatoria)

Para ejecutar correctamente este plan, el desarrollador debe consultar los siguientes documentos técnicos:

| Documento | Descripción / Valor |
| :--- | :--- |
| **[`decision-final-citas.md`](./decision-final-citas.md)** | **Estrategia Core.** Explica por qué se eligió el enfoque de "Menor Resistencia" y define los límites del alcance. |
| **[`sessionRecords.md`](../sessionRecords.md)** | **Lógica de Negocio Actual.** Detalla cómo funcionan hoy las sesiones, los estados (`Asistida` vs `Pendiente`) y el consumo de créditos. |
| **[`fase2-agendamiento-rapido.md`](./fase2-agendamiento-rapido.md)** | **Especificación Técnica Fase 3** _(archivo con nombre histórico)_. Guía detallada sobre cómo implementar el "Deep Linking" y la recepción de parámetros en `ClientSummary`. |
| **[`revision-critica-citas.md`](./revision-critica-citas.md)** | **Riesgos Detectados.** Lectura vital para evitar errores comunes (ej. datos históricos, manejo de paquetes, estados de cancelación). |
| **[`analisis-implementacion-citas.md`](./analisis-implementacion-citas.md)** | **Background.** Análisis de alternativas (Cal.com vs Custom) y justificación de decisiones técnicas. |
| **[`planning-validation-checklist.md`](../../1-funko-architecture/planning-validation-checklist.md)** | **Checklist de Validación.** Consultar **obligatoriamente al crear o modificar Server Actions** (`create-session.ts`, `update-session.ts`). Define return types correctos por operación (CREATE/UPDATE/DELETE), naming conventions y cómo preservar lógica de negocio crítica. |

---

## ✅ Definición de "Done" (Éxito)

1. **Backend:** Es técnicamente imposible crear un conflicto de horario mediante `createSession` o `updateSession`. El intento devuelve un error claro al usuario.
2. **Frontend:** Existe una ruta `/agenda` en el menú del dashboard que muestra fielmente la ocupación real basada en `SessionRecords`.
3. **UX:** El personal puede identificar un hueco libre visualmente y proceder a agendar desde la misma pantalla, sin tener que abrir múltiples pestañas manualmente.
4. **Estabilidad:** No se ha introducido ninguna regresión en el manejo de paquetes, saldos ni estados de sesión existentes.
