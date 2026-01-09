<!-- CHECAR FECHAS DE PAYMENTS EN GRÁFICO, PEDIR EXPLICACIÓN PROFUNDA DE LA LÓGICA DE LOS GRÁFICOS -->
<!-- Mostrar 5 registros en la tabla de pagos y sesiones -->


REDACTAR SOBRE SECURITY AUDIT 
<!-- Before RBAC -->
[] RBAC Completo


RBAC (Role-Based Access Control)

Separación correcta de responsabilidades
🔐 Autenticación y usuarios

El admin:
-Crea usuario y contraseña inicial, asigna rol (admin / edición / visualización), position, etc.

El usuario:
Puede cambiar en sección de perfil:
Nombre
Correo
Contraseña
Imagen (futuro)

Dado que todos los usuarios acceden exactamente al mismo conjunto de datos y la diferenciación se limita únicamente a permisos de edición o visualización, no es necesario implementar Row-Level Security (RLS).
El uso de roles de acceso es suficiente y más eficiente para este escenario.


CONTEXTO DEL PROYECTO(ANTES DE MEJORA)
Tengo una seccion en mi sidebar llamada empleados, la cual abre un formulario de registro (dashboard/registro), quiero cambiarlo a que la seccion principal de empleados sea dashboard/usuarios, y solo sea visible en sidebar por admin, dentro de la seccion debe salir una tabla crud siguiendo el estilo del proyecto de las demas tablas crud que he realizado, por row debe tener editar y eliminar, y un boton de  registrar usuario, que debería abrir la seccion ya existente de empleados que actualmente es dashboard/registro, el cual usa los campos necesarios de better auth (email, password, name, image?(future) checa mi schema.prisma para mas contexto), actualmente este es mi auth.ts:
 user: { additionalFields: { role: { type: "string", input: false, }, position: { type: "string", input: false, }, }
Tambien en mi sidebar al final hasta abajo tengo un dropdown que abre un boton de "Profile o perfil" actualmente no funciona, pero en esa sección debería solo poderse editar el usuario actualmente logeado, y solo cambiar su info personal, nombre, email y password, image será mas a futuro y por ahora null pero debe tener un diseño acorde a input de agregar imagen aunque no se use, pero debe estar disponible para futuras implementaciones.
A diferencia de dashboard/usuarios, en el crud el admin si debe poder añadir, editar y eliminar todos los campos de los usuarios, (role y position son los clave), me falto mencionarte los roles son Admin, Editor, Viewer. admin y editor pueden hacer de todo, solo que admin tiene el acceso a /dashboard/usuarios, viewer solo puede ver y editar su propio perfil, pero no puede ver botones crud o mas bien poder usarlos.

PROMPT SUGERIDO:
Estás en MODO PLANNING.
NO escribas código.
NO hagas refactors.
NO implementes features.

Tu tarea es ANALIZAR, PLANEAR y PROPONER un plan de ejecución sólido,
siguiendo estrictamente las reglas del proyecto.

========================
CONTEXTO DEL PROYECTO
========================

Framework:
- Next.js 16 (App Router)
- React Server Components
- Cache Components habilitado
- NUQS para manejo de searchParams
- Better Auth para autenticación

Arquitectura:
- modules / shared / core con reglas estrictas de importación
- Fetching atomizado
- Queries pequeñas, cache-ready
- No overfetching
- Paginación real
- Lazy fetching por tabs
- Estado en URL cuando aplica
- No estados globales innecesarios

Reglas formales:
- Seguir TODAS las reglas definidas en rules.md
- NO modificar UI salvo que se indique
- NO alterar contratos de queries
- NO introducir nuevas dependencias sin justificar

========================
MODELO DE ROLES
========================

Roles:
- Admin
- Editor
- Viewer

Permisos:
- Admin y Editor:
  - CRUD completo de entidades operativas
- Viewer:
  - Solo lectura
- SOLO Admin:
  - Acceso a /dashboard/usuarios
  - CRUD de usuarios

Todos:
- Pueden editar su propio perfil (nombre, email)

Editor:
- NO es read-only
- NO gestiona usuarios

========================
ESTADO ACTUAL
========================

✔ Queries ya atomizadas
✔ Overfetching corregido
✔ Paginación server-side
✔ NUQS funcionando
✔ Cache Components parcialmente integrados
✔ Tabs basadas en estado de URL
✔ CRUD funcional en entidades principales

Problemas detectados previamente:
- Stale data por cache mal aplicado (parcialmente resuelto)
- Refetch por cambio de tabs (esperado)
- Refresh inconsistente tras CRUD en tabs no activas (en revisión)
- URLs con searchParams manuales pueden romper la página
- hasFilters siempre activo (bug lógico)
- Sección "Empleados" mal ubicada (form directo)

========================
OBJETIVO GLOBAL
========================

Planear correctamente la evolución del sistema para:

1. Introducir gestión de usuarios de forma correcta
2. Reestructurar navegación (sidebar)
3. Mantener permisos claros (Admin vs Editor vs Viewer)
4. Reutilizar formularios existentes (NO duplicar)
5. Implementar validación robusta de searchParams (Zod + NUQS)
6. Mantener fetching mínimo y cache-safe
7. Evitar tareas innecesarias o duplicadas

========================
CAMBIOS FUNCIONALES PLANEADOS
========================

1. Navegación:
- Reemplazar sección "Empleados"
- Nueva sección:
  - /dashboard/usuarios
  - Visible SOLO para Admin
- Botón "Agregar usuario" redirige a /dashboard/registro (existente)

2. Gestión de usuarios:
- Tabla CRUD estilo existente
- Editar / eliminar por fila
- Admin puede editar:
  - name
  - email
  - role
  - position

3. Perfil de usuario:
- Nueva ruta /dashboard/profile
- Accesible desde dropdown del sidebar
- Solo permite editar:
  - name
  - email
- NO permite editar role ni position

4. SearchParams:
- Migrar a Zod
- Validar rangos, enums y defaults
- Evitar crash por URL manual
- Corregir lógica de hasFilters

========================
TU TAREA (PLANNING)
========================

Debes:

1. Analizar TODO el contexto
2. Identificar dependencias entre tareas
3. Detectar riesgos técnicos o de arquitectura
4. Proponer un ORDEN CORRECTO de ejecución
5. Indicar qué tareas deben ir juntas y cuáles separadas
6. Detectar posibles regresiones (cache, auth, permisos)
7. Proponer puntos de verificación manual entre fases

========================
FORMATO DE RESPUESTA
========================

1. Resumen ejecutivo (alto nivel)
2. Lista de riesgos detectados
3. Plan de ejecución por FASES
   - Fase 1:
   - Fase 2:
   - ...
4. Qué NO se debe hacer todavía
5. Checklist de validación por fase
6. Recomendaciones finales

========================
REGLAS CRÍTICAS
========================

❌ NO escribir código
❌ NO asumir permisos incorrectos
❌ NO proponer refactors innecesarios
❌ NO ignorar rules.md

Si detectas una violación potencial:
→ debes marcarla
→ proponer corrección en el plan

Este es un ejercicio de ARQUITECTURA y PLANEACIÓN,
no de implementación.


