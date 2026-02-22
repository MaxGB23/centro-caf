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

- [ ] **1. Crear Acción de Verificación (Backend):**
  - Desarrollar una Server Action ligera `checkClientHasActivePackage(clientId)` que verifique si el paciente tiene paquetes con sesiones disponibles (sin cargar datos excesivos).

- [ ] **2. Refactorizar `ClientSearchDialog` (UI & Flujo):**
  - Al hacer clic en un cliente de la lista de búsqueda, en lugar de un enlace `<Link>` directo, disparar la validación `checkClientHasActivePackage` para decidir el flujo.
  - Mostrar un estado de carga (`isPending`) sobre la lista o botón entero mientras se decide la ruta.

- [ ] **3. Implementar Modal "Express" de Agendamiento:**
  - Crear un nuevo componente `CreateSessionExpressDialog` (o similar) renderizado dentro de `weekly-grid.tsx`.
  - Este Dialog solo se abrirá si el cliente **SÍ** tiene un paquete activo.
  - El diseño debe ser compacto: mostrar un resumen (Nombre, Fecha, Hora, Paquete a usar) y un botón de "Confirmar Cita" que llame a `createSession`.

- [ ] **4. Configurar el "Fallback" (Flujo 10% Sin Paquete):**
  - Si la validación de paquete activo devuelve `false`, mostrar una advertencia amigable dentro de la agenda (Puede ser un Drawer, Alert o el propio texto del buscador).
  - Incluir el botón "Ir al perfil del cliente para asignar paquete", el cual redirigirá mediante `router.push(url)` manteniendo los _params_ de fecha y hora actuales, para que el `client-summary` se encargue del flujo robusto original.
