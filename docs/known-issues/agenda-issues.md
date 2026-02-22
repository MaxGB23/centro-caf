## Flujo 1
- Paciente 1 crea cita 21 feb 10:00am
- Paciente 2 crea cita 21 feb 10:30am
- Se acepta el empalme para el paciente 2 y en la agenda se muestran correctamente{

## Flujo 2
- Paciente 1 crea cita 21 feb 10:00am
- Paciente 1 crea cita 21 feb 10:30am
- Se acepta el empalme pero el sistema lanza un toast de error per con un mensaje vacio

## Flujo 3
- Paciente 1 con una cita ya existente crea cita 21 feb 10:00am, aceptando tener 2 citas pendientes, el dialog de empalme aqui aun no sale ya que no hay nadie en el horario
- Paciente 2 con una cita ya existente crea cita 21 feb 10:30am, aceptando tener 2 citas pendientes y tambien el empalme de horario. Al querer aceptar el empalme para el paciente 2, el sistema lanza un toast de error pero con un mensaje vacio

El usuario para poder crear correctamente hace lo siguiente, como el flujo está siendo bloqueado, el usuario astuto busca una solucion rapida en lo que el dev soluciona el problema. Como el crear la sesion genera problema, en cambio crea una sesion en un horario libre y despues abre "Editar sesion" y cambia la fecha y hora a la que queria originalmente, aquí el sistema si admite la creacion de la cita, un caso curioso. 

## To-do
- [x] **Evolucionar `skipWarningCode` a un Array**: Actualizar los validadores Zod en `schemas.ts` (`CreateSessionActionInput` y `UpdateSessionActionInput`) para que reciban `skipWarningCodes: z.array(z.string()).optional()`.
- [x] **Refactorizar Backend (Crear)**: Modificar `create-session.ts` para que las validaciones utilicen `skipWarningCodes?.includes(APP_ERROR_CODES...)` permitiendo saltarse múltiples candados de forma acumulativa.
- [x] **Estado Acumulativo en Frontend**: Ajustar `create-session-dialog.tsx` para que guarde las advertencias ya aceptadas en un estado local (ej. `const [bypassedWarnings, setBypassedWarnings] = useState<string[]>([])`) y mande este historial completo en los re-intentos de guardado.
- [x] **Evaluar/Implementar Prevención en `update-session.ts`**: Añadir la validación de `PENDING_SESSION_EXISTS` en el flujo de "Editar Sesión", pero **únicamente** cuando se cambie el estado de "Cancelada" a "Pendiente" (resurrección). Rescatar una cita cancelada equivale lógicamente a agendar una nueva, por lo que debería tener el mismo mecanismo de prevención para no acumularle citas fantasma al paciente.


## Mejoras de UX a futuro propuestas

Actualmente el sistema al seleccionar un espacio libre en /agenda, el usuario puede escribir el nombre del paciente a buscar, actualmente al buscar se obtiene su id lo cual al dar clic redirige a detalle cliente [id], y mediante params se pasan los datos de la cita a crear para que el modal de crear sesion ya se autocomplete. No se si el aplicar esto haga que la url se ensucie de mas para la funcionalidad que ya tenia el create session. 

La feature es que seria mas comodo para el usuario poder crear la cita desde la agenda sin necesidad de redirigirse a detalle cliente, ya que ya se obtiene el id del paciente y los demas datos necesarios para crear la cita. Podría validarse que detecte si el usuario tiene paquete activo y si no, mostrar un modal que permita crear uno. Esto no sé si sería over engineering ya que la pestaña de detalle siempre fue el lugar principal para administrar todo, client-summary era un acceso directo para tareas rapidas.

También se podría considerar crear un nuevo dialog para crear citas desde la agenda, que tenga las mismas funcionalidades que el dialog de crear cita de la pestaña de detalle, pero con la diferencia de que este se abra desde la agenda y tenga un diseño mas compacto y sin ensuciar el dialog principal con params en la url

## To-do de mejoras UX

- [x] **1. Crear Acción de Verificación (Backend):**
  - Desarrollar una Server Action ligera `checkClientHasActivePackage(clientId)` que verifique si el paciente tiene paquetes con sesiones disponibles (sin cargar datos excesivos).

- [x] **2. Refactorizar `ClientSearchDialog` (UI & Flujo):**
  - Al hacer clic en un cliente de la lista de búsqueda, en lugar de un enlace `<Link>` directo, disparar la validación `checkClientHasActivePackage` para decidir el flujo.
  - Mostrar un estado de carga (`isPending`) sobre la lista o botón entero mientras se decide la ruta.

- [x] **3. Implementar Modal "Express" de Agendamiento:**
  - Crear un nuevo componente `CreateSessionExpressDialog` (o similar) renderizado dentro de `weekly-grid.tsx`.
  - Este Dialog solo se abrirá si el cliente **SÍ** tiene un paquete activo.
  - El diseño debe ser compacto: mostrar un resumen (Nombre, Fecha, Hora, Paquete a usar) y un botón de "Confirmar Cita" que llame a `createSession`.

- [x] **4. Configurar el "Fallback" (Flujo 10% Sin Paquete):**
  - Si la validación de paquete activo devuelve `false`, mostrar una advertencia amigable dentro de la agenda (Puede ser un Drawer, Alert o el propio texto del buscador).
  - Incluir el botón "Ir al perfil del cliente para asignar paquete", el cual redirigirá mediante `router.push(url)` manteniendo los _params_ de fecha y hora actuales, para que el `client-summary` se encargue del flujo robusto original.

## Fase Evolutiva: Reutilización de Lógica de Empalmes ("Modo Mini-Poder Total")

Actualmente, el `CreateSessionExpressDialog` tira un toast de error general ante cualquier conflicto (empalmes de calendario o múltiples citas pendientes). Sin embargo, el componente `CreateSessionDialog` de la vista de cliente maneja esto de forma robusta con modales de confirmación encadenados (`ConfirmPendingSessionDialog` y `ConfirmScheduleConflictDialog`). 

Para no repetir la lógica frágil de `bypassedWarnings` en dos archivos distintos (y seguir los principios DRY - *Don't Repeat Yourself*), proponemos extraer la "Máquina de Estados de Advertencias" a un custom hook.

### Consideraciones de UX y Enrutamiento (Cuándo usar qué)
- **`<Link prefetch={false}>`:** Usar siempre por defecto para navegación estándar (ej. de una lista a un perfil). Aporta mejor UX, comportamiento nativo del navegador (clic derecho, pestañas nuevas) e integraciones SEO invisibles. 
- **`router.push()`:** Usar EXCLUSIVAMENTE cuando la navegación es **resultado de una acción condicional o de fondo**. Por ejemplo, intentar validar algo en la base de datos (`onClick` lanza una petición y, si falla, te redirijo mediante router.push).
- **`redirect()` (Backend Server Actions):** Usar cuando la protección es absoluta desde el Servidor.

### To-do de Implementación de Custom Hook

- [x] **1. Crear `useSessionWarnings` (Custom Hook):**
  - Ubicación: `src/modules/sessions/hooks/use-session-warnings.ts`
  - Responsabilidad: Mantener el estado de `pendingWarning`, `conflictWarning`, `bypassedWarnings`.
  - Exponer métodos: `handleWarning(result.warning)`, `bypassWarning(code)`, `clearWarnings()`.

- [x] **2. Refactorizar `CreateSessionDialog` (Panel Principal):**
  - Eliminar los múltiples `useState` de advertencias allí adentro.
  - Consumir el nuevo hook `useSessionWarnings`.
  - Mantener intacto el renderizado de los componentes `<ConfirmPendingSessionDialog>` y `<ConfirmScheduleConflictDialog>`, pero controlarlos a través del estado del hook.

- [x] **3. Potenciar `CreateSessionExpressDialog` (Panel de Agenda):**
  - Consumir `useSessionWarnings`.
  - Añadir `<ConfirmPendingSessionDialog>` y `<ConfirmScheduleConflictDialog>` al final de este modal para que, si el admin genera un empalme desde el calendario, pueda saltarse el candado directamente sin tener que ir a la página principal del cliente.

## To-do: Redirección Contextual (Sin Paquete / Paquete Lleno)

**Contexto:** Actualmente cuando un cliente no tiene paquete activo o su paquete está con cupo lleno, se hace un `router.push()` inmediato. El caso de "paquete lleno" abre el modal de crear sesión en el perfil del cliente, que falla con toast de "Límite alcanzado" sin contexto previo. Ambos casos merecen un diálogo que explique el motivo antes de redirigir.

**Regla de URL por caso:**
- `NO_PACKAGE` → Redirigir **con** params `?action=new-session&date=...&time=...` (el modal no abre por falta de paquete, pero aparece mágicamente al crear uno ✅ ya funciona).
- `PACKAGE_FULL` → Redirigir **sin** params (solo `/dashboard/cliente/ID`), para que el admin primero cancele una sesión o cree un nuevo paquete sin confusión.

### Pasos

- [x] **1. Actualizar `checkClientHasActivePackage` (Backend):**
  - Cambiar el tipo de retorno para distinguir entre los dos fallos:
    - `{ hasPackage: false; reason: "NO_PACKAGE" }` → no tiene ningún paquete activo.
    - `{ hasPackage: false; reason: "PACKAGE_FULL" }` → tiene paquetes activos pero todos con cupo lleno.

- [x] **2. Crear `NoPackageDialog` (UI):**
  - Ubicación: `src/modules/agenda/components/no-package-dialog.tsx`.
  - Props: `open`, `onOpenChange`, `clientId`, `reason: "NO_PACKAGE" | "PACKAGE_FULL"`, `selectedDateStr`, `selectedTimeStr`.
  - Título y mensaje dinámico según `reason`:
    - `NO_PACKAGE`: *"Sin paquete activo — Asigna un paquete en el perfil del cliente para poder agendar sesiones."*
    - `PACKAGE_FULL`: *"Paquete sin cupo — El paquete activo ya no tiene sesiones disponibles. Cancela una sesión o crea un nuevo paquete."*
  - Botón **"Cancelar"** → cierra el modal, regresa al buscador sin navegar.
  - Botón **"Ir al perfil →"** → `router.push()` con URL diferenciada:
    - `NO_PACKAGE`: incluye `?action=new-session&date=...&time=...`
    - `PACKAGE_FULL`: solo `/dashboard/cliente/ID` (sin params).

- [x] **3. Refactorizar `ClientSearchDialog` (Flujo):**
  - Eliminar el `router.push()` inmediato cuando no hay paquete.
  - Guardar en estado local: `noPackageData: { clientId, clientName, reason } | null`.
  - Renderizar `<NoPackageDialog>` condicionalmente con ese estado.

## To-do: Persistencia de Intent con sessionStorage ✅ COMPLETADO

**Contexto:** Al redirigir a un perfil sin paquete, los parámetros de URL (?date, ?time) pueden perderse si el usuario realiza acciones intermedias como crear un paquete. Usamos `sessionStorage` como un respaldo de baja latencia y costo cero para el servidor.

### Pasos Realizados

- [x] **1. Guardado en `NoPackageDialog`:**
  - Se añadió `sessionStorage.setItem("pendingSessionIntent", ...)` antes del `router.push` para **ambos casos** (`NO_PACKAGE` y `PACKAGE_FULL`).
- [x] **2. Consumo Inteligente (Lazy Intent) en `client-summary.tsx`:**
  - Se añadió un `useEffect` fallback que recupera la fecha/hora de `sessionStorage` **solo si** `!params.action` pero tiene un paquete con `availableSlots > 0`.
  - Esto significa que si el admin llega por `PACKAGE_FULL`, el modal *no se abre* de inmediato. Finge no existir hasta que el admin libere un espacio o cree un paquete.
- [x] **3. Seguridad y Limpieza:**
  - El intent solo se aplica si el `clientId` coincide con el perfil actual.
  - Se ejecuta `sessionStorage.removeItem` inmediatamente después de disparar el modal para evitar "re-pops" accidentales.
