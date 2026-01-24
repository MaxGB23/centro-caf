
# 🏗️ Estado Actual: Arquitectura de Gestión de Usuarios

Este documento registra la evolución del patrón de gestión de usuarios, pasando de lógica dispersa en Server Actions a un servicio centralizado y una clara distinción entre acciones de Administrador y Autogestión.

## 📋 Resumen del Cambio
Se ha implementado una **Capa de Servicio** (`UserManagementService`) para encapsular operaciones complejas que involucran tanto la API de Better Auth como manipulaciones directas en la base de datos (Prisma). Esto permite que las **Server Actions** sean más delgadas y se enfoquen en la validación de permisos y el manejo de errores.

---

## 층 Capas de la Arquitectura

### 1. Capa de Servicio (`src/modules/users/services/user-management.service.ts`)
Es el núcleo de la lógica de negocio para usuarios.

- **`createUserAsAdmin`**:
    - **Proceso**: Usa `auth.api.signUpEmail` para crear la identidad y luego un `prisma.user.update` para asignar campos protegidos (`role`, `position`) que están bloqueados con `input: false`.
    - **Robustez**: Implementa un mecanismo de "rollback manual": si la asignación de roles falla, el usuario creado es eliminado para mantener la consistencia.
- **`updateUserAsAdmin`**:
    - **Proceso**: Actualiza los datos del usuario directamente vía Prisma.
    - **Gestión de Contraseñas**: Utiliza `secureHash` para hashear manualmente la contraseña y actualizar la tabla `account`, permitiendo que un admin resetee contraseñas sin conocer la anterior.
    - **Éxito Parcial**: Puede retornar advertencias (warnings) si la actualización de datos fue exitosa pero la de contraseña falló.

### 2. Capa de Server Actions (`src/modules/users/actions/`)
Actúan como "Controladores" de entrada desde el servidor.

- **Responsabilidades**:
    - Validar privilegios de sesión (`validateAdmin`).
    - Delegar la ejecución al servicio.
    - Mapear errores técnicos a códigos de error de aplicación (`APP_ERROR_CODES`).
    - Manejar la invalidación de caché de Next.js (`revalidatePath`).

### 3. Capa de Autogestión (Client-Side / Profile)
Se mantiene separada de la gestión administrativa.

- **Ubicación**: `src/app/(dashboard)/dashboard/perfil/profile-info-page.tsx`
- **Patrón**: Utiliza directamente `authClient` (SDK de Better Auth).
- **Razón**: Al ser acciones realizadas por el propio usuario logueado (ej: cambiar su propio nombre o contraseña), se prefiere usar las funciones nativas de la librería que ya gestionan la sesión activa y la seguridad de campo de forma automática y segura.
- **Desde el cliente**:
  ```typescript
  await authClient.changePassword()
  await authClient.updateUser() 
  // En config auth.ts se puede añadir si el usuario puede cambiar su email (confirmar si esto es buena idea para el patron actual)
  ```
---

> [!NOTE]
> **Posible mejora** (si se confirma por el equipo):
> Existen métodos para el servidor que podrían centralizarse en el servicio:
> ```typescript
> auth.api.signUpEmail()
> auth.api.changePassword()
> auth.api.updateUser() // name, image, y campos personalizados
> auth.api.deleteUser()
> auth.api.changeEmail()
> ```
---

## ✅ Ventajas del Modelo Actual

1.  **Encapsulamiento**: La lógica de "2 pasos" para crear usuarios con roles está en un solo lugar.
2.  **Seguridad**: Los roles siguen protegidos por `input: false`, impidiendo escalada de privilegios accidental desde el cliente.
3.  **Mantenibilidad**: Las Server Actions son ahora mucho más limpias y fáciles de leer.
4.  **Consistencia de Datos**: El mecanismo de limpieza en el `createUserAsAdmin` evita "usuarios huérfanos" sin roles asignados.

## 🚧 Estado de Implementación (Checklist)
- [x] Crear `UserManagementService`.
- [x] Refactorizar `createUser` para usar el servicio.
- [x] Finalizar refactor de `updateUser` para usar el servicio (actualmente en progreso/comentado).
- [x] Centralización de códigos de error Prisma en acciones.
