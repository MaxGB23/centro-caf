
# RBAC (Role-Based Access Control) — Project Context

## 🔐 Autenticación y Gestión de Usuarios

El proyecto implementa **Role-Based Access Control (RBAC)** con una separación clara de responsabilidades entre administración de usuarios y edición de información personal.

### Roles del sistema

* **Admin**
* **Editor**
* **Viewer**

Todos los usuarios acceden al **mismo conjunto de datos**.
La diferenciación se limita **exclusivamente a permisos de acceso y edición**, por lo que **NO se requiere Row-Level Security (RLS)**.
El uso de **roles de acceso es suficiente, más simple y más eficiente** para este escenario.

---

## 👤 Responsabilidades por tipo de usuario

### Admin

* Crea usuarios y define:

  * Email
  * Contraseña inicial
  * Rol (`admin | editor | viewer`)
  * Position(fisioterapeuta, secretaria, etc)
* Puede **ver, crear, editar y eliminar** cualquier usuario.
* Es el **único rol** con acceso a la sección:

  * `/dashboard/usuarios`
* Tiene acceso completo a todas las acciones CRUD.

### Editor

* Tiene los **mismos permisos funcionales que Admin** sobre el dominio de la aplicación.
* **No tiene acceso** a la sección de administración de usuarios (`/dashboard/usuarios`).

### Viewer

* No puede acceder a vistas administrativas ni usar acciones CRUD.
* Solo puede:

  * Ver datos
  * Editar **su propio perfil**
* No debe ver botones de edición, eliminación o registro de usuarios.

---

## 🧭 Estructura actual del proyecto (antes de la mejora)

### Sidebar

* Actualmente existe una sección llamada **“Empleados”** que:

  * Navega a `/dashboard/registro`
  * Muestra un formulario de registro de usuario

### Objetivo de refactor

* Reemplazar la sección **“Empleados”** por:

  * **“Usuarios” → `/dashboard/usuarios`**
* Esta sección debe:

  * Ser visible **solo para Admin**
  * Mostrar una **tabla CRUD de usuarios**
  * Seguir el mismo diseño y patrones de las demás tablas CRUD del proyecto
  * Incluir por fila:

    * Botón de **Editar**
    * Botón de **Eliminar**
  * Incluir un botón **“Registrar usuario”** que:

    * Navegue o abra la vista existente `/dashboard/registro`

---

## 🧾 Registro de usuarios

La vista existente `/dashboard/registro`:

* Debe seguir utilizándose para crear usuarios
* Actualmente se usan los campos requeridos por **Better Auth**:

  * `email`
  * `password`
  * `name`,
  pero quisiera que se agregaran los campos para:
  * `role`
  * `position`
  * `image` (no implementado aún, solo diseño de prueba reservado para futuro)

### Contexto técnico actual (`auth.ts`)

```ts
user: {
  additionalFields: {
    role: { type: "string", input: false },
    position: { type: "string", input: false },
  }
}
```

Estos campos:

* Son gestionados **exclusivamente por Admin**
* No deben ser editables desde el perfil personal

---

## 👤 Perfil de usuario (Profile)

En el sidebar existe un dropdown inferior con la opción **“Profile / Perfil”**, actualmente sin implementar.

### Reglas del perfil:

* Aplica a **todos los usuarios**
* Solo permite editar **el usuario actualmente autenticado**
* Campos editables:

  * Nombre
  * Email
  * Contraseña
* Campo `image`:

  * Actualmente `null`
  * Debe mostrarse un **input visual preparado para imagen**
  * No funcional aún, pero diseñado para futuras implementaciones

### Restricciones:

* No se permite editar:

  * Rol
  * Position
* No se permite acceder a datos de otros usuarios

---

## 🔒 Reglas de acceso resumidas

| Rol    | /dashboard/usuarios | CRUD Usuarios | Editar Perfil Propio |
| ------ | ------------------- | ------------- | -------------------- |
| Admin  | ✅                   | ✅             | ✅                    |
| Editor | ❌                   | ❌             | ✅                    |
| Viewer | ❌                   | ❌             | ✅                    |

---

## 📌 Consideraciones clave

* La protección debe aplicarse:

  * En el **sidebar**
  * En las **rutas**
  * En **Server Components**
  * En **Server Actions**
* No se debe confiar únicamente en UI para control de permisos.
* La validación de rol debe ocurrir siempre del lado del servidor.

---

