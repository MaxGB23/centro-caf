# 📦 Package Definitions & Users - Refactor To-Do

**Fecha:** 2026-02-12  
**Objetivo:** Corregir inconsistencias menores de naming y organización  
**Versión:** 2.0 (Condensada)

---

## 🎯 Principios del Refactor

### Return Types del Proyecto (NO CAMBIAR):
```typescript
// CREATE → Entity o ID (flexibilidad futura)
createPackageDef: Promise<ActionResult<PackageDefinition>>  ✅
createUser: Promise<ActionResult<{ userId: string }>>       ✅ (seguridad)

// UPDATE (PUT) → Entity (flexibilidad futura)
updatePackageDef: Promise<ActionResult<PackageDefinition>>  ✅ (flexibilidad futura)
updatePackage: Promise<ActionResult<ClientPackage>>         ✅ (flexibilidad futura)

// UPDATE (PATCH) → void o Entity (según necesidad de revalidación)
updatePackageDefStatus: Promise<ActionResult<void>>         ✅ (PATCH simple, revalidateTag)
updateSessionStatus: Promise<ActionResult<SessionRecord>>   ✅ (PATCH, necesita entity para revalidatePath)
updateUser: Promise<ActionResult<void>>                     ✅ (warning pattern)

// DELETE → void (SIEMPRE, incluso con warning)
deletePackageDefinition: Promise<ActionResult<void>>        ✅ (con warning pattern)
deleteUser: Promise<ActionResult<void>>                     ✅
```

---

# 📦 Package Definitions Module

## 📊 Estado Actual

| Archivo | Estado | Acción |
|---------|--------|--------|
| `create-package-def.ts` | ✅ Retorna `PackageDefinition` | Ninguna |
| `update-package-def.ts` | ❌ Retorna `void` | Cambiar a `PackageDefinition` + naming |
| `delete-package-definition.ts` | ✅ Retorna `void` + warning | Solo naming |
| `toggle-package-status.ts` | ❌ Nombre incorrecto | Renombrar a `update-package-def-status.ts` + naming |
| `schemas.ts` | ❌ Usa `id` genérico | Cambiar a `packageDefId` |
| `utils.ts` | ❌ No existe | Crear |
| Dialogs | ❌ Usan `any`, no desestructuran | Actualizar |

---

## 🔄 Fase 1: Schemas

### Task 1.1: Actualizar schemas.ts

**Archivo:** `src/modules/package-definitions/schemas.ts`

**Cambios:**
```typescript
// ANTES
updatePackageDefSchema = z.object({
  id: z.string(),  // ❌
  // ...
});

deletePackageDefSchema = z.object({
  id: z.string(),  // ❌
});

togglePackageDefSchema = z.object({  // ❌ Nombre incorrecto
  id: z.string(),  // ❌
});

// DESPUÉS
updatePackageDefSchema = z.object({
  packageDefId: z.string(),  // ✅
  // ...
});

deletePackageDefSchema = z.object({
  packageDefId: z.string(),  // ✅
});

updatePackageDefStatusSchema = z.object({  // ✅ Renombrado
  packageDefId: z.string(),  // ✅
});

export type UpdatePackageDefStatusInput = z.infer<typeof updatePackageDefStatusSchema>;
```

**Checklist:**
- [x] Renombrar `id` → `packageDefId` en 3 schemas
- [x] Renombrar `togglePackageDefSchema` → `updatePackageDefStatusSchema`
- [x] Exportar tipo `UpdatePackageDefStatusInput`
- [x] Ejecutar `pnpm tsc --noEmit` (habrá errores temporales)

---

### Task 1.2: Crear utils.ts

**Archivo:** `src/modules/package-definitions/utils.ts`
<!-- create y update defaults -->
**Contenido:**
```typescript
import type { PackageDefinition } from "@/core/db/generated/prisma/client";
import type { UpdatePackageDefInput } from "./schemas";

export function getUpdatePackageDefDefaults(
  packageDef: PackageDefinition
): UpdatePackageDefInput {
  return {
    packageDefId: packageDef.id,
    name: packageDef.name,
    price: packageDef.price,
    status: packageDef.status,
    description: packageDef.description ?? "",
  };
}
```

**Checklist:**
- [x] Crear archivo `utils.ts`
- [x] Copiar contenido
- [x] Ejecutar `pnpm tsc --noEmit`

---

## 🔄 Fase 2: Actions

### Task 2.1: Actualizar update-package-def.ts

**Archivo:** `src/modules/package-definitions/actions/update-package-def.ts`

**✅ DECISIÓN:** CAMBIAR a `PackageDefinition` (flexibilidad futura)

**Cambios:**
```typescript
import type { PackageDefinition } from "@/core/db/generated/prisma/client";
// ... otros imports

export async function updatePackageDef(
  data: UpdatePackageDefInput,
): Promise<ActionResult<PackageDefinition>> {  // ✅ Cambiar a PackageDefinition
  const result = updatePackageDefSchema.safeParse(data);
  
  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }
  
  try {
    await validateAdmin();
    
    const { packageDefId, name, price, status, description } = result.data;
    
    const pkg = await prisma.packageDefinition.update({  // ✅ Capturar resultado
      where: { id: packageDefId },
      data: { name, price, status, description: description || null },
    });
    
    revalidateTag("package-definitions", { expire: 0 } as any);
    return { success: true, data: pkg };  // ✅ Retornar entity
  } catch (error) {
    return handleActionError(error);
  }
}
```

**Checklist:**
- [x] Importar tipo `PackageDefinition`
- [x] Cambiar return type: `Promise<ActionResult<void>>` → `Promise<ActionResult<PackageDefinition>>`
- [x] Actualizar desestructuración: `id` → `packageDefId`
- [x] Capturar resultado de `prisma.packageDefinition.update()` en `pkg`
- [x] Cambiar return: `data: undefined` → `data: pkg`
- [x] Actualizar `where: { id }` → `where: { id: packageDefId }`
- [x] Agregar `as any` a `revalidateTag`

---

### Task 2.2: Actualizar delete-package-definition.ts

**Archivo:** `src/modules/package-definitions/actions/delete-package-definition.ts`

**⚠️ CRÍTICO:** MANTENER return type `void` y warning pattern

**Cambios:**
```typescript
export async function deletePackageDefinition(
  data: DeletePackageDefInput,
): Promise<ActionResult<void>> {  // ✅ MANTENER void
  // ...
  const { packageDefId } = result.data;  // ✅ Cambio aquí
  
  // ✅ MANTENER: Validación de uso
  const usageCount = await prisma.clientPackage.count({
    where: { packageType: packageDefId },  // ✅ Actualizar
  });
  
  // ✅ MANTENER: Warning pattern
  if (usageCount > 0) {
    return {
      success: false,
      warning: {
        code: APP_ERROR_CODES.PACKAGE_DEF_IN_USE,
        message: getErrorMessage(APP_ERROR_CODES.PACKAGE_DEF_IN_USE),
        data: { inUse: true, affectedClients: usageCount },
      },
    };
  }
  
  await prisma.packageDefinition.delete({
    where: { id: packageDefId },  // ✅ Actualizar
  });
  
  revalidateTag("package-definitions", { expire: 0 } as any);
  return { success: true, data: undefined };  // ✅ MANTENER void
}
```

**Checklist:**
- [x] **NO cambiar** return type (debe ser `void`)
- [x] Actualizar desestructuración: `id` → `packageDefId`
- [x] **MANTENER** validación de `usageCount`
- [x] **MANTENER** warning pattern
- [x] Actualizar `where` clauses

---

### Task 2.3: Renombrar y actualizar toggle-package-status.ts

**Archivo origen:** `src/modules/package-definitions/actions/toggle-package-status.ts`  
**Archivo destino:** `src/modules/package-definitions/actions/update-package-def-status.ts`

**✅ DECISIÓN:** Renombrar a `update-package-def-status.ts` + MANTENER `void`

**Razones:**
- Consistencia con `update-session-status.ts`
- Es un PATCH (solo actualiza status)
- No necesita entity para revalidación (usa `revalidateTag`)

**Cambios:**
```typescript
// update-package-def-status.ts (renombrado)
export async function updatePackageDefStatus(  // ✅ Renombrar función
  input: UpdatePackageDefStatusInput,  // ✅ Renombrar tipo
): Promise<ActionResult<void>> {  // ✅ MANTENER void
  const result = updatePackageDefStatusSchema.safeParse(input);  // ✅ Renombrar schema
  
  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }
  
  try {
    await validateAdmin();
    const { packageDefId } = result.data;  // ✅ Cambio aquí
    
    const pkg = await prisma.packageDefinition.findUnique({
      where: { id: packageDefId },  // ✅ Actualizar
    });
    
    if (!pkg) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }
    
    const newStatus = pkg.status === "Activo" ? "Inactivo" : "Activo";
    
    await prisma.packageDefinition.update({
      where: { id: packageDefId },  // ✅ Actualizar
      data: { status: newStatus },
    });
    
    revalidateTag("package-definitions", { expire: 0 } as any);
    return { success: true, data: undefined };  // ✅ MANTENER void
  } catch (error) {
    return handleActionError(error);
  }
}
```

**Checklist:**
- [x] Renombrar archivo: `toggle-package-status.ts` → `update-package-def-status.ts`
- [x] Renombrar función: `togglePackageStatus` → `updatePackageDefStatus`
- [x] Actualizar desestructuración: `id` → `packageDefId`
- [x] Actualizar `where` clauses
- [x] Agregar `as any` a `revalidateTag`
- [x] **NO cambiar** return type (mantener `void`)
- [x] Actualizar imports en `archive-confirm-dialog.tsx`
- [x] Actualizar llamada en dialog: `togglePackageStatus` → `updatePackageDefStatus`

---

## 🔄 Fase 3: Dialogs

### Task 3.1: Actualizar edit-package-def-dialog.tsx

**Archivo:** `src/modules/package-definitions/components/dialogs/edit-package-def-dialog.tsx`

**Cambios:**
```typescript
// ANTES
const form = useForm<any>({  // ❌
  defaultValues: {
    id: packageDef.id,  // ❌
    // ...
  },
});

// DESPUÉS
import { getUpdatePackageDefDefaults } from "../../utils";

const form = useForm<UpdatePackageDefInput>({  // ✅
  resolver: zodResolver(updatePackageDefSchema),
  defaultValues: getUpdatePackageDefDefaults(packageDef),  // ✅
});

const result = await updatePackageDef({
  packageDefId: packageDef.id,  // ✅
  // ...
});
```

**Checklist:**
- [x] Importar utils y tipos
- [x] Usar `getUpdatePackageDefDefaults`
- [x] Cambiar `id` → `packageDefId` en llamada al action
- [x] Remover `any`

---

### Task 3.2: Actualizar delete-package-def-dialog.tsx

**Cambios:**
```typescript
// ANTES
await deletePackageDefinition({ id: packageDef.id });

// DESPUÉS
await deletePackageDefinition({ packageDefId: packageDef.id });
```

**Checklist:**
- [x] Actualizar parámetro en llamada al action

---

### Task 3.3: Actualizar archive-confirm-dialog.tsx

**Archivo:** `src/modules/package-definitions/components/dialogs/archive-confirm-dialog.tsx`

**Cambios:**
```typescript
// ANTES
import { togglePackageStatus } from "../../actions/toggle-package-status";
// ...
await togglePackageStatus({ id: pkg.id });

// DESPUÉS
import { updatePackageDefStatus } from "../../actions/update-package-def-status";
// ...
await updatePackageDefStatus({ packageDefId: pkg.id });
```

**Checklist:**
- [x] Actualizar import a `update-package-def-status`
- [x] Actualizar llamada a `updatePackageDefStatus`
- [x] Actualizar parámetro: `id` → `packageDefId`

---

## ✅ Testing

- [x] `pnpm tsc --noEmit`
- [x] `pnpm build`
- [x] Testing manual: Crear, editar, eliminar, toggle status

---

# 👥 Users Module

## 📊 Estado Actual

| Archivo | Estado | Acción |
|---------|--------|--------|
| `create-user.ts` | ✅ Retorna `{ userId }` | Ninguna |
| `update-user.ts` | ✅ Retorna `void` + warning | Solo naming |
| `delete-user.ts` | ✅ Retorna `void` | Mover schema + naming |
| `schemas.ts` | ❌ Usa `id` genérico | Cambiar a `userId` |
| `utils.ts` | ✅ Existe | Ninguna |
| Dialogs | ⚠️ Usan `id` | Actualizar a `userId` |

---

## 🔄 Fase U1: Schemas

### Task U1.1: Mover deleteUserSchema a schemas.ts

**Origen:** `src/modules/users/actions/delete-user.ts`  
**Destino:** `src/modules/users/schemas.ts`

**Agregar a schemas.ts:**
```typescript
export const deleteUserSchema = z.object({
  userId: z.string().uuid(),  // ✅ userId, no id
});

export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
```

**Actualizar delete-user.ts:**
```typescript
import { deleteUserSchema, type DeleteUserInput } from "../schemas";

export async function deleteUser(
  data: DeleteUserInput,  // ✅ Usar tipo
): Promise<ActionResult<void>> {
  // ...
}
```

**Checklist:**
- [x] Agregar schema a `schemas.ts`
- [x] Exportar tipo
- [x] Actualizar import en `delete-user.ts`
- [x] Eliminar schema inline

---

### Task U1.2: Renombrar id → userId en schemas

**Archivo:** `src/modules/users/schemas.ts`

**Cambios:**
```typescript
// ANTES
updateUserActionSchema = z.object({
  id: z.string().uuid(),  // ❌
  data: updateUserFormSchema,
});

// DESPUÉS
updateUserActionSchema = z.object({
  userId: z.string().uuid(),  // ✅
  data: updateUserFormSchema,
});
```

**Checklist:**
- [x] Renombrar `id` → `userId`
- [x] Ejecutar `pnpm tsc --noEmit` (habrá errores temporales)

---

## 🔄 Fase U2: Dialogs

### Task U2.1: Actualizar edit-user-dialog.tsx

**Cambios:**
```typescript
// ANTES
await updateUser({
  id: user.id,  // ❌
  data: values,
});

// DESPUÉS
await updateUser({
  userId: user.id,  // ✅
  data: values,
});
```

**Checklist:**
- [x] Cambiar parámetro en llamada al action

---

### Task U2.2: Actualizar delete-user-dialog.tsx

**Cambios:**
```typescript
// ANTES
await deleteUser({ id: userId });

// DESPUÉS
await deleteUser({ userId });
```

**Checklist:**
- [x] Cambiar parámetro en llamada al action

---

## ✅ Testing

- [x] `pnpm tsc --noEmit`
- [x] `pnpm build`
- [x] Testing manual: Crear, editar, eliminar usuarios

---

## 🎉 Criterios de Éxito

### Package Definitions:
1. ✅ Schemas usan `packageDefId`
2. ✅ `utils.ts` existe
3. ✅ Dialogs usan tipos correctos
4. ✅ DELETE retorna `void` con warning
5. ✅ Build pasa sin errores

### Users:
1. ✅ Schemas usan `userId`
2. ✅ `deleteUserSchema` en `schemas.ts`
3. ✅ Dialogs usan `userId`
4. ✅ Return types correctos (userId, void, void)
5. ✅ Build pasa sin errores

---

## 📚 Referencias

- **Patrones:** `docs/planning-validation-checklist.md`
- **Naming:** `docs/architecture/naming-id.md`
- **Auditorías:**
  - `docs/refactoring/package-definitions-consistency-audit.md`
  - `docs/refactoring/users-consistency-audit.md`

---

**Estimación total:** ~2-3 horas  
**Última actualización:** 2026-02-12
