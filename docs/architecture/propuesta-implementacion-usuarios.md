# Propuesta de Implementación Robusta: Gestión de Usuarios (Admin)

Este documento describe una propuesta arquitectónica para mejorar la robustez y mantenibilidad del sistema de gestión de usuarios, respetando estrictamente la restricción de seguridad `input: false` para los campos de roles y permisos.

## Objetivo
Estandarizar el flujo híbrido (Better Auth + Prisma) mediante patrones de diseño que aislen la lógica de negocio, mejoren la seguridad transaccional y faciliten el mantenimiento futuro.

## 1. Patrón de Capa de Servicio (Service Layer)

Actualmente, la lógica de "crear usuario y luego asignar rol" vive dentro de las *Server Actions*. Propongo mover esta lógica a una capa de servicio dedicada (`src/modules/users/services/user-management.service.ts`).

### Beneficios
- **Desacoplamiento:** Las *Server Actions* solo se encargan de validar entrada/salida y permisos HTTP. La lógica "sucia" de coordinar Auth+DB vive en el servicio.
- **Reutilización:** Si en el futuro necesitas crear usuarios desde un script de seed o un webhook, usas el servicio, no la Action.

### Implementación Propuesta

```typescript
// src/modules/users/services/user-management.service.ts

export const UserManagementService = {
  /**
   * Crea un usuario y asegura la consistencia de su rol.
   * Implementa una transacción compensatoria: si falla la asignación de rol, borra el usuario.
   */
  async createWithRole(data: CreateUserInput) {
    let newUserId: string | null = null;
    
    try {
      // Paso 1: Crear identidad base (Better Auth)
      const res = await auth.api.signUpEmail({
        body: {
          email: data.email,
          password: data.password,
          name: data.name,
        },
        asResponse: false
      });
      
      if (!res?.user) throw new Error("FALLO_CREACION_AUTH");
      newUserId = res.user.id;

      // Paso 2: Elevar privilegios (Prisma)
      // Esto asegura que el campo 'input: false' solo se toque aquí
      await prisma.user.update({
        where: { id: newUserId },
        data: {
          role: data.role,
          position: data.position
        }
      });

      return { success: true, userId: newUserId };

    } catch (error) {
      // Transacción Compensatoria (Rollback manual)
      if (newUserId) {
        await prisma.user.delete({ where: { id: newUserId } }).catch(console.error);
      }
      throw error; // Re-lanzar para que la Action lo maneje
    }
  },

  /**
   * Centraliza la actualización de Admin, incluyendo el hashing manual de password
   */
  async updateAsAdmin(id: string, data: UpdateUserInput) {
    // ... lógica de actualización y hashPassword centralizada aquí
  }
};
```

## 2. Transacciones Compensatorias (Compensating Transactions)

Dado que `auth.api.signUpEmail` y `prisma.user.update` no comparten necesariamente la misma transacción de base de datos (Better Auth gestiona su propia conexión interna), existe el riesgo de crear un "Usuario Fantasma" (usuario creado pero sin rol asignado si el paso 2 falla).

**Propuesta:**
Implementar siempre un bloque `try/catch` que ejecute un `delete` del usuario creado si la asignación de roles falla inmediatamente después. Esto simula una atomicidad y evita datos corruptos en la BD.

## 3. Abstracción de Criptografía

El uso directo de `import { hashPassword } from "better-auth/crypto"` en múltiples archivos crea una dependencia fuerte a la implementación interna de la librería.

**Propuesta:**
Crear un wrapper simple en `src/core/auth/crypto-utils.ts`.

```typescript
// src/core/auth/crypto-utils.ts
import { hashPassword as libHash } from "better-auth/crypto";

/**
 * Wrapper para el hashing de contraseñas.
 * Nos protege si Better Auth cambia su API de crypto o si decidimos cambiar de librería.
 */
export async function secureHash(password: string) {
  return libHash(password);
}
```

## 4. Tipado Estricto de "Contexto Admin"

Para evitar repetir `validateAdmin()` y el destructuring manual en cada action, se puede usar un patrón de *Higher Order Function* para actions administrativas.

**Propuesta:**

```typescript
// src/core/auth/action-utils.ts

export async function authenticatedAction<T>(
  action: (ctx: { user: User, session: Session }) => Promise<T>
) {
  const ctx = await validateSession();
  return action(ctx);
}

export async function adminAction<T>(
  action: (ctx: { user: User, session: Session }) => Promise<T>
) {
  const ctx = await validateAdmin(); // Ya lanza error si falla
  return action(ctx);
}

// Uso en delete-user.ts
export const deleteUser = async (id: string) => {
  return adminAction(async ({ user }) => {
    if (user.id === id) throw new Error("No te puedes borrar a ti mismo");
    // logic...
  });
};
```

## Resumen de Mejoras

| Área | Estado Actual | Propuesta |
| :--- | :--- | :--- |
| **Lógica de Negocio** | Dispersa en Actions | Centralizada en `UserManagementService` |
| **Integridad de Datos** | Riesgo de usuarios sin rol si falla el update | Transacciones Compensatorias (Rollback manual) |
| **Dependencia Crypto** | Import directo en actions | Wrapper `crypto-utils` |
| **Seguridad de Acciones** | Llamadas manuales a `validateAdmin` | Pattern `adminAction` wrapper |

Estas mejoras mantienen la seguridad de `input: false` pero profesionalizan la gestión del código alrededor de esa restricción.
