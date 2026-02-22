# 🗓️ Análisis: Gestión de Sesiones desde el Weekly Grid

Este documento evalúa la viabilidad, ventajas y desventajas de incorporar acciones de administración de sesiones (Asistida, Cancelada, Editar) directamente en la vista de calendario semanal (`weekly-grid.tsx`).

## 📌 Contexto
Actualmente, `weekly-grid.tsx` permite visualizar los "huecos" del calendario y agendar nuevas sesiones dando clic a los espacios libres. Sin embargo, cuando un bloque ya contiene una cita, el elemento sirve solo como componente visual e informativo (con un Tooltip). La intención es proveer herramientas de administración para esa sesión sin salir del contexto de la agenda.

## ⚖️ Alternativas de Implementación

### Alternativa 1: Redirección al Perfil del Cliente
Al hacer clic en la tarjeta de la sesión en el calendario, redirigir al usuario mediante `router.push( /dashboard/cliente/${slot.clientId} )`.

**✅ Pros:**
- **Implementación extremadamente sencilla:** Solo requiere modificar el div actual de la tarjeta y añadirle la redirección (y agregar el `clientId` a la consulta de Prisma en `getWeeklySlots`).
- **Mantiene el Grid ligero:** No se añaden menús desplegables, modales ocultos, ni lógica de mutaciones al componente `weekly-grid`. Mantiene el "Separation of Concerns".
- **Contexto completo:** Obliga al administrador a ver los datos completos del paciente, historial de sesiones y su estatus de pagos u otros adeudos antes de interactuar.

**❌ Contras:**
- **Fricción (Mala UX para revisiones en lote):** Si al final del día la recepcionista quiere marcar que 5 clientes asistieron, tendría que entrar a 5 perfiles distintos, generar 5 cargas de página y 5 clics al botón de "Atrás". Es un flujo pesado para tareas repetitivas comunes.

---

### Alternativa 2: Dropdown/Popover de Acciones (El Modelo de SessionTable)
Envolver la tarjeta de la sesión en un `<DropdownMenu>` (o invocar un Modal propio al hacer clic en ella). Al accionarse, muestra "Marcar Asistida", "Cancelar", "Editar" tal como está implementado en `sessions-actions.tsx`.

**✅ Pros:**
- **Excelente UX:** El administrador puede actualizar toda la semana de un vistazo. 
- **Consistencia:** El usuario ya conoce este patrón porque existe en el "Client Summary" y en la "Sessions Table". Mismo lenguaje visual y de interacción.
- **Productividad:** Se reutilizan hooks existentes como `useSessionStatus` directamente en la agenda para actualizaciones optimistas.

**❌ Contras:**
- **Espacio en UI:** Las tarjetas del `weekly-grid` son pequeñas (`height` min de 60px). Meter botones extra (como un ícono de menú ⋮) puede saturar visualmente el recuadro.
- **Complejidad de Tipos (Schemas):** Los diálogos de Editar (`EditSessionDialog`) asumen recibir todo un tipo `SessionRow`. Actualmente la consulta de la agenda (`AgendaSlot`) trae un payload optimizado (muy ligero). Se tendría que enriquecer la consulta de Prisma o hacer fecthing adicional cuando el usuario pida abrir el "Editar".
- **Conflictos en Renderizado:** Actualmente tienes un `Tooltip` sobre la tarjeta. Usar un `Tooltip` y un `DropdownMenu` sobre el mismo elemento a veces puede generar comportamientos raros de Z-index o cierres accidentales.

---

## 💡 Recomendación: La Solución Híbrida 

La mejor ruta hacia la escalabilidad y una UX estelar para este proyecto sería una combinación adaptada al caso de uso de un Calendario:

1. **Reemplazar el `Tooltip` por un `Popover` o `Dialog` lateral rápido.**
   - En vez de poner todo un menú dentro de la miniatura de 3x3 cm, hacer que el **clic entero sobre la tarjeta de color de la cita** abra un "Detalle de Cita" en forma de Popover o un pequeño Panel lateral.
### Detalles de la Interfaz (El Menú Híbrido)
1. **Contenido del Panel Rápido:**
   - Nombre, hora real, edad, y estatus.
   - Dos botones gigantes (PATCH rápido): **"✅ Marcar Asistida" | "❌ Cancelar"** (solo visibles si la sesión es "Pendiente").
   - Un botón de acción avanzada: **"✏️ Editar Sesión"** (abre el modal completo).
   - Un enlace pequeño al final: `"Ir al perfil detallado del cliente ↗"`

### Integrando la Edición Completa ("Editar Sesión")

¿Es buena idea tener un "Update Completo" desde la Agenda? **Definitivamente sí**. 
Los cambios de horario o reprogramaciones ("mover la cita para mañana") son operaciones comunes que el administrador hace mientras mira los espacios vacíos del calendario. 

**Estrategia para incluir `EditSessionDialog` sin ahogar el Free Tier:**
1. **Evitar sobrecargar el Initial Load:** Actualmente `get-weekly-slots.ts` devuelve minutas ligeras (`AgendaSlot`). Si obligamos a que esta query cargue toda la data necesaria para editar (paquetes disponibles del cliente, notas, etc.), mataríamos la ventaja del Free Tier.
2. **Solución _Lazy Fetch_ (Carga Perezosa):** 
   - En el menú Híbrido se incluye la opción "Editar Sesión".
   - El componente `<EditSessionDialog>` (o uno nuevo adaptado) no debe recibir toda la data de antemano. Al abrirse, él mismo ejecuta un _Server Component Fetch_ temporal (ej. `useQuery` o una Acción) pasándole solo el `sessionId`, para descargar los detalles y los paquetes del paciente de manera aislada.
3. **Modal a nivel de Grid (Singleton):** 
   - No renderices un `<EditSessionDialog>` escondido por cada una de las 40 citas pintadas en la semana. 
   - Renderiza un único `<EditSessionDialog>` al final de `weekly-grid.tsx` y contrólalo mediante un estado `const [editingSessionId, setEditingSessionId] = useState<string | null>(null)`. Solo cuando tenga un ID, se abre y busca su data.

### Conclusión
La inclusión tanto de acciones **PATCH** rápidas (Marcar Asistida) como de una ruta de **UPDATE** completo (Reprogramar/Editar) hace que este calendario se comporte como un software de alto nivel. Siempre y cuando la data del UPDATE completo se cargue bajo demanda (*Lazy Load*) y no multiplicando modales invisibles, el desempeño y los costos en Vercel/Neon seguirán manteniéndose extremadamente bajos.

---

## 💸 Impacto en Free Tiers (NeonDB & Vercel)

Al diseñar para capas gratuitas (Vercel Serverless Functions + Neon Serverless Postgres), debemos ser paranoicos con el uso de CPU (duración de la función Vercel) y con el número de consultas/RAM (NeonDB Compute).

### Análisis de la Solución 1: "Redirección a Perfil" (El enfoque pesado)
Si un administrador quiere marcar 10 citas como "Asistidas" al final del día y lo forzamos a entrar a 10 perfiles distintos:
- Genera **10 Request separados a Vercel** para cargar la página `/dashboard/cliente/[id]`.
- Cada página de cliente hace Fetch a sus métricas (paquetes, deudas, historia clínica). ¡Es una **avalancha de Queries a NeonDB**!
- Genera 10 mutaciones desde la página.
- Genera 10 redirecciones de vuelta.
- **Veredicto Free Tier:** 🛑 Malo. Consume tiempo de cómputo renderizando HTML/RSC inútiles y despierta el pool de conexiones de Neon repetidamente para obtener datos que el usuario ni siquiera quería leer (solo quería cambiar un estatus).

### Análisis de la Solución "Híbrida" en el Calendario (RECOMENDADO)
Implementar el menú rápido directo en la cuadrícula de la agenda:
- El `weekly-grid` ya hizo el gasto de CPU y Query una sola vez cuando se cargó.
- Dar clic en la cita abre el modal **100% en el cliente (Navegador)**, costo de Vercel/Neon: **0**.
- Cuando presionan "Marcar Asistida", se ejecuta la Server Action `updateSessionStatus()`. Esta es una mutación atómica: hace **1 sola conexión rápida (UPDATE session...)**, consume `< 50ms` de Vercel y retorna el nuevo estado al cliente.
- El cliente (React) se rehidrata optimísticamente.
- **Veredicto Free Tier:** ✅ Excelente. Es el patrón ideal para arquitecturas Serverless. Evitas traer cascadas de datos a una página nueva; simplemente ejecutas la mutación como un _Remote Procedure Call_ (RPC) atómico.

### Cargas Estáticas y Optimizaciones Adicionales
Para asegurar que la vista "Híbrida" nunca estrese a Neon:
- Al agregar el campo `clientId` a la consulta de la agenda (`get-weekly-slots`), **es una operación marginal neta de 0 costo**. `clientId` ya está en la tabla `Appointment`, el compilador SQL lo extrae en el mismo ciclo de lectura de la fila.
- `useSessionStatus` maneja internamente las promesas. Si el usuario da clic rápido a 5 sesiones, Vercel levanta 5 lambdas ligeros de mutación asíncrona que tu Pool de Conexiones Neon absorbe instantáneamente (<100ms de cómputo en Vercel por llamada = casi invisible para las 100 horas/mes del Free Tier).

**Conclusión Final:** La Solución Híbrida no solo da una UX de escritorio superior, sino que **ahorra recursos del servidor** al evitar Full Page Reloads en Vercel y eludir queries masivas a modelos relacionados (Client -> Packages -> Appointments) que sucederían si se forzara al usuario a entrar al Dashboard de Cliente cada vez.

---

## 📋 To-Do de Implementación (Checklist)

Para llevar a cabo esta solución paso a paso, sigue este orden:

- [ ] **1. Actualizar Types y Queries (Backend):**
  - Modificar `getWeeklySlots` en `src/modules/agenda/queries/get-weekly-slots.ts` para que el `select` de Prisma incluya `clientId`.
  - Actualizar el tipo `AgendaSlot` para que refleje este nuevo campo (`clientId: string`).

- [ ] **2. Modificar el Frontend (Weekly Grid):**
  - En `weekly-grid.tsx`, reemplazar el componente envoltorio `<Tooltip>` de cada cita coloreada por un `<Popover>` o `<DropdownMenu>`.
  - Importar e inicializar el hook `useSessionStatus()` para habilitar optimizaciones del lado cliente durante las mutaciones (PATCH).

- [ ] **3. Implementar Panel de Acciones Rápidas (PATCH):**
  - Añadir botón de "✅ Marcar Asistida" (llamando a `updateStatus(id, 'Asistida')`), visible solo si `status === "Pendiente"`.
  - Añadir botón de "❌ Cancelar" (llamando a `updateStatus(id, 'Cancelada')`), visible solo si `status === "Pendiente"`.
  - Añadir opción "👤 Ver perfil del cliente" que enlace hacia `/dashboard/cliente/${slot.clientId}`.
  - Asegurar llamadas a `e.stopPropagation()` al hacer clic en estos botones para que no se detone el "Crear Sesión" del fondo libre.

- [ ] **4. Preparar la Edición Completa (Lazy Fetch & Singleton Modal):**
  - Crear o adaptar un Componente tipo `EditSessionDialog` que sea capaz de recibir un `sessionId`, cargar su data de manera asíncrona (`useQuery` o Fetch Action) y renderizar el formulario.
  - Declarar un estado global para la edición (`const [editingSessionId, setEditingSessionId] = useState<string | null>(null)`) en la raíz de `weekly-grid.tsx`.
  - Renderizar **un solo `<LazyEditSessionDialog>`** al final de `weekly-grid.tsx`, ligado a este estado.
  - Añadir el botón "✏️ Editar Sesión" en el Dropdown del grid, el cual simplemente hace `setEditingSessionId(slot.id)` y cierra el Dropdown.
