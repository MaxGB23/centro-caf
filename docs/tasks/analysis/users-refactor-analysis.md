# 🕵️ Análisis de Refactorización: Módulo Users

Este documento analiza la aplicabilidad de las fases del Plan Maestro de Refactorización en el módulo de Administración de Usuarios (`src/modules/users`), considerando su naturaleza sensible (Auth Better-Auth + Prisma).

---

## 🚦 Resumen de Viabilidad

| Fase | Descripción | Aplicabilidad | Riesgo | Comentarios |
| :--- | :--- | :--- | :--- | :--- |
| **1. Seguridad** | Eliminar IDs inseguros | 🟢 Alta | Bajo | `updateUser` ya recibe `id` en el objeto, pero debería separar `userId` del payload de datos. |
| **2. Consistencia** | Helpers de Defaults | 🟢 Alta | Bajo | `CreateUserDialog` y `EditUserDialog` definen defaults inline. Se pueden extraer helpers. |
| **3. Type Safety** | Enums Estrictos | 🔴 Crítica | Medio | Actualmente `role` y `position` se castean a `any` o `string`. Deben usar los Zod Enums. |
| **4. Nomenclatura** | `userId` vs `id` | 🟡 Media | Bajo | Verificar `updateUserFormSchema`. El ID no debería ser parte del schema de "Valores del Formulario", sino argumento de la acción. |
| **5. Props UI** | Props Estrictas | ✅ Cumple | Bajo | `EditUserDialog` ya recibe `user: UserData` obligatorio. |
| **6. Dialogs** | Estandarización | 🟡 Media | Bajo | Verificar si `CreateUserDialog` sigue patrón estricto. |

---

## 🔍 Hallazgos Detallados

### 1. Type Safety (Prioridad Alta)
Actualmente, `EditUserDialog` define arrays locales para roles y posiciones:
```typescript
const roles = ["Admin", "Editor", "Viewer"];
// vs
import { roleEnum } from "../../schemas";
```
Además, en los default values se hace casting inseguro:
```typescript
role: user.role as any, // ❌ Peligroso
```
**Acción Recomendada:**
- Exportar tipos `Role` y `Position` inferidos de Zod.
- Usar `options={Object.values(RoleEnum)}` en los selects.
- Eliminar `any` y asegurar que `UserData` venga tipado desde la base de datos (Prisma) coincidiendo con el Enum.

### 2. Helpers de Valores por Defecto
El código de los diálogos tiene lógica de inicialización mezclada:
```typescript
defaultValues: {
  id: user.id, // ❌ El ID no debería estar en los valores del formulario UI
  name: user.name,
  password: "", // Lógica específica de password vacía
  // ...
}
```
**Acción Recomendada:**
- Crear `getUserDefaults(user?: UserData)` en `users/utils.ts` o dentro del componente.
- Separar el `id` de los valores del formulario (`FormValues`). El formulario solo debe tener los campos editables por el usuario. El ID se pasa a la Server Action como segundo argumento o en un wrapper binder.

### 3. Schemas e IDs
En `schemas.ts`:
```typescript
export const updateUserFormSchema = z.object({
    id: z.string(), // ⚠️ Esto mezcla conceptos
    // ...
});
```
Idealmente, `UpdateUserFormValues` (UI) no debería saber del ID. El ID es un contrato de la Acción, no del Formulario visual.
**Acción Recomendada:**
- Crear `updateUserActionSchema` separado de `updateUserFormSchema`.

### 4. Interacción con Better-Auth
El módulo usa `better-auth` para gestión de sesiones, pero `prisma` para gestión de usuarios (aparentemente).
- **Riesgo:** Al cambiar roles o emails, se debe asegurar que la sesión de Better-Auth se invalide o actualice si es necesario.
- **Acción:** Revisar si `updateUser` invoca funciones de administración de Better-Auth o solo toca la tabla `User` de Prisma. Si solo toca Prisma, verificar que Better-Auth lea de ahí en tiempo real.

---

## 📝 Plan de Ejecución Sugerido para Users

1.  **Refactor de Tipos**: Alinear `schemas.ts` con la DB y exportar Enums.
2.  **Limpieza de Schemas**: Separar `FormSchema` (UI) de `ActionSchema` (Lógica).
3.  **Refactor UI**: Implementar `getEditUserDefaults` y eliminar `as any`.
4.  **Testing Manual**: Verificar login/logout tras editar un usuario.

Este módulo puede beneficiarse enormemente de las Fases 2 y 3.
