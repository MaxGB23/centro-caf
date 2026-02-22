# Arquitectura y Flujo del Sistema de Agenda

Este documento detalla la arquitectura técnica y el flujo de Experiencia de Usuario (UX/UI) del módulo de Agenda implementado en el Dashboard del Centro CAF.

## 1. Visión General
El módulo de agenda tiene como objetivo centralizar la gestión del tiempo y detectar empalmes (Double-Booking). La filosofía técnica detrás de este submódulo es mantener una carga mínima sobre la base de datos y la red (Free Tier Friendly), paginando de manera temporal la información y abstrayendo la creación formal de sesiones a los perfiles individuales de los clientes mediante *Deep Linking*.

## 2. Flujos de Navegación y Estado

### 2.1 El Calendario (Weekly Grid)
- **Ruta principal:** `/dashboard/agenda`
- **Estado Dinámico URL:** Se utiliza la librería `nuqs` para manejar el estado de la fecha seleccionada en la URL (p.ej.: `?date=2026-02-16`). Esto permite compartir enlaces a semanas específicas y evita el peso del manejo complejo en `useState`.
- **Server Components:** El contenedor principal `page.tsx` es un React Server Component que hace un fetching al backend y provee los datos pre-renderizados al grid del navegador. El componente visual es `WeeklyGrid.tsx` (Client component) para manejar estado reactivo y eventos *onClick*.

### 2.2 Eficiencia de Base de Datos y Rendimiento
Para evitar lecturas masivas a Supabase/Neon (Vercel Postgres):
1. **Filtros Temporales (Paginación Temporal):** La consulta SQL (vía Prisma en `getWeeklySlots`) restringe brutalmente la salida de datos usando un bloque estricto de Lunes a Sábado (`sessionDate >= InicioSemana AND sessionDate <= FinSemana`). 
2. **Uso de Índice (Index):** Se agregó `@@index([sessionDate])` al modelo `SessionRecord` en Prisma, lo que hace las búsquedas de rango temporal casi instantáneas (O(log n)).
3. **Payload Minificado:** En `get-weekly-slots.ts`, Prisma omite las relaciones y la gran mayoría de columnas. Solo viajan por la red 4 datos por cita al Cliente: `id`, `date`, `status` y `clientName`. 

## 3. Flujo Dinámico: Agendamiento desde la Agenda
El sistema fomenta que los agendamientos nazcan en la Agenda y terminen en el Perfil. Este flujo está impulsado por la URL.

1. **Interacción Inicial:** La asistente hace clic en una "cajita Libre" del grid del calendario (Ej. Lunes 11:30).
2. **Búsqueda (Client Search):** Se despliega el modal `ClientSearchDialog`. Este invoca asíncronamente un Server Action `search-clients-action.ts` que permite buscar personas activas en el consultorio optimizado (filtra por sub-cadenas `contains`).
3. **Deep Linking (Viaje al Perfil):** Al clickear al paciente deseado, Next.js realiza un enrutamiento fuerte al perfil del cliente inyectando la intención por URL (Query Parameters):
   ```
   /dashboard/cliente/[ID]?action=new-session&date=2026-02-16&time=11:30
   ```
4. **Captura Receptiva (Client Profile):** 
   - El componente `ClientSummary.tsx` está pre-configurado para rastrear la variable de URL `action=new-session`.
   - Cuando la lee positiva, "Autodetona" y abre silenciosamente el cuadro de diálogo `<CreateSessionDialog>`.
   - Inyecta directamente `date` y `time` al formulario de React Hook Form de Zod. Esto elimina la necesidad de pasar contexto global complejo pesado (Redux/Zustand) usando la URL como el Transportador Universal.

## 4. Arquitectura de Defensas y Validaciones en Cascada (Edge Cases)

Los Server Actions (`create-session.ts` y `update-session.ts`) son la última barrera transaccional y cuentan con defensas anidadas diseñadas para notificar a la secretaria mediante advertencias y confirmaciones. 

Si la Secretaria intenta romper reglas semánticas, las defensas avisan y solicitan autorización excepcional (Override). Para esto **se usa una cascada de advertencias**, saltándose reglas de forma singular e independiente usando el identificador `skipWarningCode`.

### El Flujo Backend de Validación:
1. **Verificación Límite de Paquete:** Si la persona consumió sus N sesiones (y no está cancelada), se devuelve error Duro (`MAX_SESSIONS_REACHED`). El proceso muere ahí. No puede subyugarse.

2. **Verificación Citas Pendientes:** (Evaluación si el Warning `APP_ERROR_CODES.PENDING_SESSION_EXISTS` no viene desactivado).
   - *Lógica:* Se evita que un cliente tenga citas fantasmas no-cobradas en un paquete si ya se generó otra nueva. 
   - *Bloqueo:* Devuelve un JSON de estado Fallido, pero con payload `warning` y la Fecha de la Cita Problema.
   - *Override:* La secretaria presiona "Forzar creación". Se lanza nuevamene pero con un flag  `skipWarningCode: 'PENDING_SESSION_EXISTS'`. El servidor ignora este bloque y salta a la evaluación #3.

3. **Verificación de Empalme (Schedule Conflict / Double-Booking):** (Evaluación si el Warning `APP_ERROR_CODES.SCHEDULE_CONFLICT` no viene desactivado).
   - *Lógica:* Verifica comparando un Timestamp Exacto (`sessionDate == targetDate`) si el bloque de ese minuto ya le pertenece a otro paciente que esté `Asistida` o `Pendiente`.
   - *Bloqueo:* Devuelve al React-Client la orden de mostrar el Modal Peligroso (Rojo intenso) `<ConfirmScheduleConflictDialog>`, adjuntándole al Front el nombre del paciente conflictivo recuperado del JOIN del Server Action.
   - *Override (Final):* La usuaria presiona el botón rojo crítico. Se dispara de nuevo el Server Action enviando `skipWarningCode: 'SCHEDULE_CONFLICT'`. El servidor deja pasar el double-booking y guarda en DataBase.

> **Nota Crítica sobre Double Booking Visual:** La agenda `WeeklyGrid.tsx` se programó inteligentemente usando `.filter().slice(0, 2)` procesando bloques cada hora. Si la secretaria obliga los guardados por empalme, el grid soporta dibujarle encima la caja nueva, aguantando hasta 2 tarjetas empalmadas visualmente antes de volverse invisiblemente restrictivo para la interfaz chica de Mobile pero preservado matemáticamente.

## 5. Tipado y Redondeo Mágico Temporal 

Con el fin de estandarizar la captura de base de datos a futuro de flujos ambiguos. 
Se desarrolló `formatToRoundedLocalInputTime()` en los utilitarios de `date-helpers.ts` para que si un usuario humano hace trigger manual de creacíon de cita a deshoras (p.ej. `11:42`), el helper de javascript manipula y limpia la caja forzosamente a bloques ordenados de medía hora (`11:30`), protegiendo el diseño minimalista de la base de datos de saltos raros y colisiones silentes de un solo minuto. Todo calculando matematicamente el CDMX Offset y cuidando saltos de medianoche.

## 6. Stack Tecnológico del Calendario (Custom Build)

A diferencia de usar librerías pesadas (como FullCalendar), el calendario está construido de forma atómica para máximo control:

- **Estructura y Layout (HTML/CSS):**
  - Usa **CSS Grid** (`gridTemplateColumns: "80px repeat(6, 1fr)"`) para crear la alineación perfecta entre la columna de horas y los 6 días de la semana (Lunes a Sábado).
  - Utiliza **Tailwind CSS** para todo el estilado, bordes y estados de hover.
- **Lógica de Fechas (date-fns):**
  - Es la única librería externa de lógica. Se encarga de calcular el inicio de semana (`startOfWeek`), sumar días (`addDays`) y formatear encabezados.
- **Estado y Navegación (nuqs):**
  - Manejo de persistencia en URL mediante `useQueryState`. Esto permite que la fecha seleccionada (`?date=YYYY-MM-DD`) sobreviva a recargas de página y sea compartible.
- **Componentes de UI (shadcn/ui):**
  - Utiliza componentes del sistema: `Button`, `Tooltip` y `ClientSearchDialog` para mantener la consistencia visual.

