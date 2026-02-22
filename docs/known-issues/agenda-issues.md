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
