# Sistema de Agenda y Control de Disponibilidad "Invisible"

Este documento detalla los pasos para implementar las features de seguridad (`Guardia de Tráfico`) y visibilidad (`Visor de Agenda`) para evitar Double Booking sin alterar el flujo actual.

## Contexto y Referencias

*   **Plan Maestro:** `docs/arquitectura-caf/analisis-features/plan-maestro-citas.md`
*   **Lógica de Protección:** `docs/arquitectura-caf/analisis-features/decision-final-citas.md`
*   **Deep Linking:** `docs/arquitectura-caf/analisis-features/fase2-agendamiento-rapido.md`

---
 
## ✅ Fase 1: Protección Backend "Guardia de Tráfico" (Crítico)

Esta fase implementa la validación de seguridad a nivel de base de datos para impedir citas duplicadas en el mismo horario. Es invisible pero fundamental.

### 1. Actualización del Schema (Prisma)
- [x] Agregar índice `@@index([sessionDate])` al modelo `SessionRecord` en `prisma/schema.prisma`.
    - **Objetivo:** Optimizar consultas frecuentes por fecha.
- [x] Ejecutar migración: `pnpm prisma migrate dev --name add_session_date_index`.
- [x] Verificar que el cliente de Prisma se regeneró correctamente (`postinstall`).

### 2. Implementación de Validación en `createSession`
- [x] Modificar `src/modules/sessions/actions/create-session.ts`.
- [x] **Antes** de crear la sesión, ejecutar query de verificación:
    ```typescript
    const existingSession = await prisma.sessionRecord.findFirst({
      where: {
        sessionDate: parseCDMXToUTC(sessionDate, sessionTime), // Asegurar misma conversión
        status: { in: ["Pendiente", "Asistida"] }, // Ignorar Canceladas
      },
    });
    ```
- [x] Si existe conflicto, retornar error específico:
    ```typescript
    return {
      success: false,
      code: "SCHEDULE_CONFLICT", // Nuevo código
      error: "Este horario ya está ocupado por otro paciente.",
    };
    ```
- [x] Asegurar que el flag `force: true` (existente) permita saltar esta validación SOLO si es intencional (Admin override).

### 3. Implementación de Validación en `updateSession`
- [x] Modificar `src/modules/sessions/actions/update-session.ts` (si existe, o verificar donde se edita fecha/hora).
- [x] Aplicar la misma lógica de validación anterior al cambiar fecha/hora de una sesión existente.
    - **Nota:** Excluir la propia sesión (`id !== currentSessionId`) de la búsqueda de conflictos.

---

## 📅 Fase 2: Visor de Agenda (Solo Lectura)

Esta fase crea la herramienta visual para que la secretaria encuentre huecos libres.

### 1. Estructura de Página
- [x] Crear ruta `src/app/dashboard/agenda/page.tsx`.
- [x] Implementar `AgendaView` (Server Component) que reciba `searchParams` (fecha inicio/fin).
- [x] Implementar `WeeklyGrid` (Client Component) para navegación interactiva de semanas.

### 2. Query de Disponibilidad
- [x] Crear server action o query: `src/modules/agenda/queries/get-weekly-slots.ts`.
- [x] Input: `startDate`, `endDate`.
- [x] Output: Array de objetos ligeros: `{ date: Date, status: string, clientName: string }`.
    - **Nota:** Solo traer data necesaria para pintar bloques rojos/grises. No traer todo el objeto `Client` o `SessionRecord`.

### 3. Interfaz Gráfica (Grid)
- [x] Diseñar Grid CSS simple:
    - Eje X: Lunes - Sábado.
    - Eje Y: 9:00 AM - 8:00 PM (horas operativas).
- [x] Mapear los slots ocupados sobre el Grid.
    - **Color:** Rojo/Gris para ocupado. Blanco para libre.
    - **Contenido:** Nombre corto del paciente (ej. "Juan P.").

---

## 🔗 Fase 3: Conexión Fluida (Deep Linking)

Esta fase conecta la Agenda con el perfil del cliente para agilizar la captura.

### 1. Navegación Inteligente
- [x] En `/agenda`, al hacer clic en un slot vacío:
    - Abrir un pequeño `Combobox` / Buscador de Clientes (`ClientSearchDialog`).
- [x] Al seleccionar cliente, navegar a:
    `/dashboard/cliente/[id]?action=new-session&date=YYYY-MM-DD&time=HH:mm`

### 2. Recepción en `ClientDetailView`
- [x] Modificar `src/modules/clients/components/details/client-summary.tsx`.
- [x] Leer `searchParams` en `useEffect`.
- [x] Si `action === "new-session"`, abrir `CreateSessionDialog`.

### 3. Adaptación del Diálogo
- [x] Modificar `src/modules/sessions/components/create-session-dialog.tsx`.
- [x] Aceptar props opcionales: `initialDate`, `initialTime`.
- [x] Usar estos valores como `defaultValues` en `useForm` si existen, sobreescribiendo el default de "hoy".

---

## 🧪 Validación Final

- [ ] Intentar crear dos sesiones a la misma hora desde postman/consola -> Debe fallar.
- [ ] Intentar mover una sesión a una hora ocupada -> Debe fallar.
- [ ] Verificar que la Agenda carga rápido (< 200ms) gracias al índice.
- [ ] Flujo completo: Clic en Agenda -> Redirección -> Modal Abierto con datos correctos.
