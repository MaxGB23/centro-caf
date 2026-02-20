# 📅 Propuesta de Feature: Gestión de Citas con Calendario

## 1. Contexto y motivación

Actualmente el sistema permite registrar sesiones desde distintos puntos de la aplicación:

* **Client Summary** (acceso rápido desde el detalle del cliente)
* **Tabla de Packages** (CRUD clásico seleccionando un paquete)

Inicialmente se contempló la integración con **Cal.com** para la gestión de citas. Sin embargo, el flujo de negocio cambió:

* Las citas ya **no se agendan automáticamente** por usuarios externos.
* El contacto con pacientes se gestiona principalmente vía **WhatsApp**.
* El cliente desea **control total y manual** sobre la agenda para evitar reservas inválidas o abusivas.

Esto abre la necesidad de:

* Un **calendario interno** como fuente de verdad.
* Una **UI clara y centralizada** para crear, mover y cancelar citas.
* Evitar duplicar lógica de agenda en múltiples pantallas.

---

## 2. Objetivo de la feature

Implementar una **sección dedicada a la gestión de citas** basada en un calendario, que permita:

* Visualizar disponibilidad real.
* Crear y administrar citas manualmente.
* Validar colisiones de horarios.
* Mantener coherencia entre agenda, sesiones y paquetes.

El sistema debe ser **predecible, explícito y fácil de extender** en el futuro.

---

## 3. Principios de diseño

Esta propuesta se apoya en los siguientes principios:

1. **Single Source of Truth**
   El calendario y las citas deben vivir en un solo lugar del sistema.

2. **Separación de responsabilidades**

   * Agenda ≠ sesión asistida
   * Agenda ≠ paquete

3. **Cero magia oculta (fase inicial)**
   No se realizarán asignaciones automáticas ni reglas implícitas complejas.

4. **Escalabilidad**
   La solución debe permitir incorporar en el futuro:

   * Horarios por profesional
   * Sincronización externa
   * Vista pública de disponibilidad

---

## 4. Arquitectura de UI propuesta

### 4.1 Ruta central: `/citas`

Se propone crear una nueva sección principal:

```
/citas
```

Esta ruta será el **centro de gravedad** de la agenda.

#### Responsabilidades de `/citas`

* Mostrar un **calendario** (vista semanal / diaria).
* Visualizar:

  * Citas programadas
  * Horarios ocupados
  * Estados de las citas
* Crear, reprogramar y cancelar citas.
* Validar disponibilidad real antes de crear una cita.

👉 **Toda acción que implique decidir fecha y hora debe pasar por esta vista.**

---

### 4.2 Rutas de contexto

#### `/clientes/[id]`

Esta ruta seguirá siendo el **detalle del cliente**, no la agenda.

Mantiene:

* Resumen del paquete activo
* Sesiones completadas
* Adeudos
* Próxima sesión (solo lectura)
* Acciones clínicas rápidas (marcar asistida / cancelada)

Cambia:

* ❌ No crear citas directamente desde aquí
* ✅ Redirigir al calendario con contexto

Ejemplo:

```
/citas?clientId=123
```

---

## 5. Flujo de creación de citas

### 5.1 Flujo principal

1. Usuario navega a `/citas`.
2. Visualiza el calendario con la disponibilidad actual.
3. Hace click sobre un **slot libre**.
4. Se abre un **modal de creación de cita**.
5. El usuario confirma:

   * Fecha y hora
   * Profesional asignado
   * Cliente (opcional)
   * Notas internas
6. El sistema valida colisiones.
7. Se crea la cita y se refleja inmediatamente en el calendario.

---

### 5.2 Modal de creación de cita

El modal será un componente reutilizable.

Campos sugeridos:

* Fecha (prellenada)
* Hora inicio
* Hora fin
* Profesional / usuario responsable
* Cliente (opcional)
* Paquete asociado (si aplica)
* Notas internas

Validaciones:

* No permitir solapamientos con otras citas activas.
* No permitir crear citas fuera de rango válido (si se define disponibilidad base).

---

## 6. Relación con Client Summary

El componente **ClientSummary** seguirá siendo un panel de acceso rápido.

### Se mantiene:

* Visualización de estado del paquete
* Sesiones completadas / totales
* Adeudo actual
* Próxima sesión
* Acciones:

  * Marcar sesión como asistida
  * Cancelar sesión

### Se modifica:

En lugar de crear una sesión directamente:

* El botón "Sesión" redirige a `/citas` con contexto del cliente.

Ejemplo:

```ts
router.push(`/citas?clientId=${client.id}`)
```

Esto evita duplicar lógica de agenda y mantiene una UX consistente.

---

## 7. Modelo conceptual de datos (alto nivel)

### Appointment (Cita)

* Representa un **evento en el calendario**.
* Es la fuente de verdad para disponibilidad.
* Tiene estado propio (Scheduled, Cancelled, etc.).

### SessionRecord (Sesión)

* Representa la **asistencia clínica**.
* Puede existir solo si hubo una cita.
* Su estado no define disponibilidad futura.

Relación:

* Una cita puede existir sin sesión asistida.
* Una sesión asistida siempre proviene de una cita.

---

## 8. Validación de colisiones

Antes de crear una cita, el sistema debe verificar:

* Que no exista otra cita activa que se solape en el mismo rango horario.
* Las citas canceladas no bloquean horarios.

Esto se valida inicialmente en la capa de aplicación.

---

## 9. Decisiones explícitas (fase actual)

✔ No habrá auto-asignación de profesionales.
✔ No habrá reservas públicas.
✔ No se usará Cal.com como fuente de verdad.
✔ El calendario es administrativo.

Estas decisiones simplifican la implementación inicial y reducen riesgos.

---

## 10. Consideraciones futuras

La arquitectura propuesta permite evolucionar hacia:

* Definición de horarios por profesional
* Vista pública de disponibilidad (solo lectura)
* Sincronización con Google Calendar
* Reglas de asignación automática

Nada de esto bloquea la implementación actual.

---

## 11. Resumen ejecutivo

* Se crea una sección `/citas` como núcleo de la agenda.
* El calendario es la única fuente de verdad para citas.
* `ClientSummary` se mantiene como panel rápido, no como scheduler.
* Se elimina la dependencia conceptual de Cal.com.
* La solución es clara, controlada y escalable.

---

📌 **Esta propuesta busca reducir complejidad, evitar duplicación de lógica y preparar el sistema para crecer sin refactors costosos.**



---

## 🛡️ Validación de Conflictos de Horario (Single-Resource)

Implementación técnica para asegurar que el **único fisioterapeuta** disponible no tenga doble reserva ("Double Booking").

**Nota sobre el estado 'Asistida':**
Es imprescindible incluir las sesiones **Asistidas** en esta validación. Funcionalmente, esto previene conflictos en casos operativos donde una sesión se adelanta (ej. un paciente toma el turno de otro que canceló). Aunque la sesión ya se marque como completada, ese espacio de tiempo fue consumido por el fisioterapeuta y debe permanecer bloqueado para evitar sobre-agendamiento.

### 🚨 Objetivo Crítico
> **El sistema debe impedir terminantemente la creación o reprogramación de una cita si ya existe OTRA sesión con estado `Pendiente` o `Asistida` en ese mismo horario.**

Esta validación es vital para evitar solapamientos, incluso si la sesión en conflicto ya ocurrió (`Asistida`), protegiendo la agenda contra errores humanos como adelantos de consulta o registros duplicados inadvertidos.

### 1. Regla de Negocio
* **Restricción Global:** Solo existe 1 fisioterapeuta atendiendo a todos los pacientes.
* **Condición Bloqueante:** Si existe *cualquier* registro en `session_records` con la misma fecha/hora exacta y estado `Pendiente` o `Asistida`, la nueva solicitud debe ser rechazada (salvo `force` explícito).

### 2. Estrategia de Implementación
En `create-session.ts` (Server Action):

1.  **Scope Global:** Eliminar el filtro `clientId` al buscar conflictos.
2.  **Query de Validación:**
    ```typescript
    const conflict = await prisma.sessionRecord.findFirst({
      where: {
        sessionDate: targetDateUTC,     // Match exacto
        status: { in: ["Pendiente", "Asistida"] } // Ignorar Canceladas
      }
    });
    ```
3.  **Allow Force:** Si existe conflicto, permitir crear solo si `force: true` (para casos excepcionales/emergencias).

### 3. Optimización para Infraestructura (Free Tier - PaaS (Vercel) y DB (Neon))
Dado que el proyecto opera con **recursos limitados (CPU compartido, Compute time en neon, Edge Requests, Fluid Active CPU, function invocations,conexiones restringidas, etc.)** típicos de planes **Gratuitos (PaaS y DB Free Tier)**, esta consulta debe ser extremadamente eficiente para no saturar el servidor ni provocar latencia en la creación de sesiones.

Para garantizar el rendimiento bajo estas restricciones:

* **Índice Requerido:** Agregar en `schema.prisma`:
    ```prisma
    model SessionRecord {
      // ...
      @@index([sessionDate]) // 🚀 Búsqueda O(1) en lugar de O(N)
    }
    ```
