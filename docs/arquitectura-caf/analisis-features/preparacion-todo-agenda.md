# 📋 Preparación de To-Do: Implementación de Sistema de Citas y Disponibilidad

Este documento prepara el terreno para la creación de las tareas (To-Do) técnicas, asegurando el cumplimiento de la arquitectura del proyecto y las mejores prácticas definidas en `planning-validation-checklist.md`.

## 1. Validación de Arquitectura y Patrones

### A. Server Components vs Client Components
- **Patrón:** Separación estricta de responsabilidades.
- **Validación:**
    - `NextSessionDisplay` es `use client` (interactivo).
    - `ClientSummary` es `use client` (interactivo).
    - La nueva página `/agenda` debe ser **Server Component** por defecto para el fetch inicial, con islas de interactividad (`use client`) solo para los botones de navegación de semana/día.

### B. Gestión de Estado y Server Actions
- **Patrón:** `useTransition` + `toast` en componentes cliente. Actions retornan `ActionResult<T>`.
- **Validación:**
    - Las nuevas validaciones en `createSession` deben retornar `APP_ERROR_CODES.SCHEDULE_CONFLICT` (o similar) en lugar de lanzar excepciones planas.
    - El frontend debe manejar este código de error específicamente para mostrar un mensaje amigable.

### C. Esquema de Base de Datos (Prisma)
- **Regla:** Tocar *solo lo necesario*.
- **Plan:**
    - **No** crear tabla `Appointment` nueva (por decisión de "Fase 1").
    - **Sí** agregar índice en `SessionRecord` para optimizar búsquedas por fecha: `@@index([sessionDate])`.
    - **Justificación:** Las consultas del "Guardia de Tráfico" filtrarán intensivamente por `sessionDate`. Sin índice, el rendimiento degradará con el tiempo.

### D. Naming Conventions (`naming-id.md`)
- **Regla:** `id` en objeto, `{entity}Id` en referencias.
- **Aplicación:**
    - URL Params: `?clientId=xyz` (correcto) vs `?id=xyz` (ambiguo).
    - Props: `initialDate` (correcto).

---

## 2. Estrategia de Implementación (Fase por Fase)

### Fase 1: Backend "Guardia de Tráfico" (Seguridad)
*Esta fase no tiene impacto visual, pero es bloqueante para la seguridad.*

1.  **DB Schema:** Agregar índice `@@index([sessionDate])` a `SessionRecord`.
2.  **Server Action (`createSession`):**
    *   Agregar Query de verificación de conflicto antes de la creación.
    *   Criterio: `status IN ['Pendiente', 'Asistida']` AND `sessionDate === newSessionDate`.
    *   Excepción: Si `force === true` (ya existente en la lógica, asegurar que cubra este caso).
3.  **Error Handling:** Registrar nuevo código de error `SCHEDULE_CONFLICT`.

### Fase 2: Visor de Agenda (Frontend)
*Nueva ruta de solo lectura.*

1.  **Ruta:** `src/app/dashboard/agenda/page.tsx`.
2.  **Componentes:**
    *   `AgendaView`: Container principal.
    *   `WeekGrid`: Grilla CSS (Lunes-Sábado, 9am-8pm).
    *   `AgendaSlot`: Bloque visual de sesión (Rojo=Ocupado, Blanco=Libre).
3.  **Data Fetching:**
    *   Nuevo Query: `getWeeklySessions(startDate, endDate)`.
    *   Debe retornar solo lo necesario para pintar: `date`, `status`, `clientName` (parcial).

### Fase 3: Deep Linking (Agilidad)
*Conexión entre Agenda y Perfil.*

1.  **Componente `ClientSummary`:**
    *   Leer `searchParams` (`action`, `date`, `time`).
    *   Disparar apertura de `CreateSessionDialog`.
2.  **Componente `CreateSessionDialog`:**
    *   Aceptar `defaultDate` y `defaultTime` props.
    *   Resetear formulario con estos valores si están presentes.

---

## 3. Checklist de Validación Pre-To-Do

- [x] **Patrón Real Verificado:** Se usa `useTransition` en todos los diálogos actuales.
- [x] **Return Types:** `createSession` ya retorna `ActionResult<Session>`. La validación solo agregará un caso de error, sin cambiar la firma.
- [x] **Breaking Changes:** Agregar un índice es seguro. La validación extra en el backend podría bloquear flujos existentes si hay datos corruptos, pero es el comportamiento deseado (seguridad).
- [x] **Dependencias:** Fase 1 (Backend) es prerequisito para que la Fase 2 (Agenda) muestre datos reales confiables.

## 4. Próximos Pasos (Creación de Archivos To-Do)

Procederé a crear el archivo de tareas en `docs/tasks/to-do/future/implement_agenda_system.md` con el desglose técnico fino.
