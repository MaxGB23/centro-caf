# Gestión de usuarios admin con Better Auth (estado actual)

## Contexto

En la aplicación existen **dos flujos claramente separados**:

1. **Flujo de usuario final (self‑service)**

   * Edición de perfil individual
   * Cambio de contraseña propio
   * Totalmente gestionado por **Better Auth APIs**

2. **Flujo administrativo (admin panel)**

   * Creación de usuarios
   * Edición de datos no expuestos al usuario
   * Reset / sobreescritura de contraseña
   * Acceso restringido a administradores

Este documento explica **por qué el flujo admin NO usa ciertas APIs de Better Auth** y por qué la implementación actual es intencional.

---

## Creación de usuarios (admin)

### Implementación actual

```ts
auth.api.signUpEmail({ email, password, name })
```

Luego:

```ts
prisma.user.update({ role, position })
```

### Justificación

* `signUpEmail` es la **forma oficial documentada** de crear usuarios con email/password.
* Better Auth crea correctamente:

  * `user`
  * `account` (provider: credential)
* Los campos `role` y `position` están marcados como `additional fields` con `input: false`, por lo que:

  * No son responsabilidad de Better Auth
  * Deben gestionarse desde la base de datos

✅ **Esta combinación está alineada con la documentación oficial.**

---

## Actualización de usuario (admin)

### Campos estándar (`name`, `email`)

Actualmente se actualizan con Prisma:

```ts
prisma.user.update({ name, email })
```

📌 Nota:

* Better Auth **prefiere** usar `updateUser` / Admin Plugin
* Sin embargo, editar estos campos directamente **no rompe el modelo de datos**
* Se acepta como decisión consciente para el panel admin

---

### Campos adicionales (`role`, `position`)

```ts
prisma.user.update({ role, position })
```

### Justificación

* Estos campos **no forman parte del contrato de Better Auth**
* Están fuera del alcance de sus APIs
* Prisma directo es el enfoque correcto

✅ **Totalmente válido y esperado**

---

## Contraseña (admin reset)

### Problema con `changePassword`

* `changePassword` **requiere `currentPassword`**
* Un administrador **no conoce la contraseña actual del usuario**
* El caso de uso es un **reset / override**, no un cambio voluntario

➡️ Por diseño, `changePassword` **NO aplica al flujo admin**

---

### Implementación actual

```ts
import { hashPassword } from "better-auth/crypto";

const hashed = await hashPassword(newPassword);

await prisma.account.updateMany({
  where: { userId, providerId: "credential" },
  data: { password: hashed }
});
```

### Justificación técnica

* Se usa **`better-auth/crypto`**, no un hash custom
* Garantiza:

  * Algoritmo consistente con Better Auth
  * Compatibilidad futura
* Se actualiza:

  * Tabla correcta (`account`)
  * Provider correcto (`credential`)

📌 Esto NO es un bypass inseguro, es un **reset administrativo controlado**

---

## ¿Por qué no usamos aún el Admin Plugin?

Better Auth ofrece un **Admin Plugin** que incluye:

* `admin.updateUser`
* `admin.setUserPassword`
* `admin.removeUser`

### Motivo actual

* El flujo admin ya está implementado
* La solución actual:

  * Es segura
  * Es consistente
  * Usa APIs oficiales de crypto
* Migrar al Admin Plugin es una **mejora futura**, no un bug

➡️ **No hay urgencia técnica para cambiar ahora**

---

## Decisión de arquitectura (resumen)

| Área                    | Enfoque                     |
| ----------------------- | --------------------------- |
| Usuario final           | Better Auth APIs            |
| Admin create user       | Better Auth + Prisma        |
| Admin edit campos extra | Prisma                      |
| Admin reset password    | Prisma + better-auth/crypto |
| Hashing                 | `better-auth/crypto`        |

---

## Nota para futuros mantenedores

Este diseño es **intencional**.

Si en el futuro se decide:

* Activar Admin Plugin
* Centralizar lógica admin en Better Auth

La migración es posible sin romper compatibilidad,
porque:

* El hashing ya usa APIs oficiales
* El modelo de datos no se desvía del esquema esperado

---

## TL;DR

* `changePassword` no aplica al admin (requiere contraseña actual)
* El reset admin se hace de forma segura
* No estamos rompiendo Better Auth
* El Admin Plugin es una mejora futura, no un requisito actual
