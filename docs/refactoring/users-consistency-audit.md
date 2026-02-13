# Users Module - Consistency Audit

**Fecha:** 2026-02-12  
**Módulo analizado:** `src/modules/users/`  
**Módulo de referencia:** `src/modules/packages/`  
**Objetivo:** Identificar inconsistencias con patrones establecidos

---

## 📊 Resumen Ejecutivo

### Estado General: 🟢 MAYORMENTE CONSISTENTE

El módulo `users` sigue **correctamente** el patrón del proyecto en la mayoría de aspectos. Solo presenta **2 inconsistencias menores** relacionadas con naming de IDs y ubicación de schemas.

### ⚠️ CORRECCIÓN IMPORTANTE

**Análisis inicial incorrecto:** La auditoría original sugería que actions deberían retornar entities, pero esto **NO es el patrón del proyecto**.

**Patrón real del proyecto:**
- ✅ **Delete actions** → Retornan `void` (consistente en TODO el proyecto)
- ✅ **Update actions** → Retornan `void` O entity según necesidad de negocio
  - `update-user` → `void` (correcto, usa warning pattern)
  - `update-package` → `ClientPackage` (necesita entity para revalidación)

### Puntuación de Consistencia

| Aspecto | Estado | Nota |
|---------|--------|------|
| ✅ Archivo `utils.ts` | **EXISTE** | Tiene helpers de defaults |
| ✅ Dialogs usan utils | **CORRECTO** | Usan `getCreateUserDefaults()` y `getUpdateUserDefaults()` |
| ✅ Type safety en handlers | **CORRECTO** | Usan tipos específicos, no `any` |
| ✅ Desestructuración en dialogs | **CORRECTO** | Dialogs pasan datos correctamente |
| ✅ Actions retornan void | **CORRECTO** | Sigue patrón del proyecto |
| ❌ Naming de IDs en schemas | **INCORRECTO** | Usa `id` genérico en lugar de `userId` |
| ⚠️ Schema de delete inline | **INCONSISTENTE** | Schema definido en action, no en `schemas.ts` |

**Puntuación:** 5/7 (71% consistente) → **Actualizado de 57%**

---

## 🔴 Inconsistencia 1: Naming de IDs en Schemas

### Problema

El schema de `updateUser` usa `id` genérico en lugar de `userId`.

### Evidencia

**`schemas.ts` (L75-78):**
```typescript
export const updateUserActionSchema = z.object({
  id: z.string().uuid().or(z.string()),  // ❌ Debería ser userId
  data: updateUserFormSchema,
});
```

### Comparación con Patrón Correcto

**`packages/schemas.ts`:**
```typescript
export const updatePackageActionSchema = updatePackageFormSchema.extend({
  packageId: z.string().uuid(),  // ✅ Usa packageId
});
```

**`docs/architecture/naming-id.md` (L15-25):**
```markdown
## Regla: Schemas y Server Actions

En **schemas de Zod** y **Server Actions**, SIEMPRE usa `{entity}Id`:

✅ Correcto:
- `clientId: z.string().uuid()`
- `packageId: z.string().uuid()`
- `userId: z.string().uuid()`

❌ Incorrecto:
- `id: z.string().uuid()`
```

### Impacto

- ❌ **Violación de convención:** No sigue `naming-id.md`
- ❌ **Inconsistencia con otros módulos:** `packages` usa `packageId`
- ⚠️ **Confusión en código:** No es claro qué entidad representa el `id`

### Solución Requerida

```typescript
// schemas.ts
export const updateUserActionSchema = z.object({
  userId: z.string().uuid(),  // ✅ Cambio aquí
  data: updateUserFormSchema,
});

export type UpdateUserActionInput = z.input<typeof updateUserActionSchema>;
// Esto generará: { userId: string; data: UpdateUserFormValues }
```

**Breaking Change:** Esto requiere actualizar:
- `update-user.ts` action para desestructurar `userId`
- `edit-user-dialog.tsx` para pasar `userId` en lugar de `id`

---

## ⚠️ Inconsistencia 2: Schema de Delete Inline

### Problema

El schema `deleteUserSchema` está definido **dentro del action file** en lugar de en `schemas.ts`.

### Evidencia

**`delete-user.ts` (L12-14):**
```typescript
const deleteUserSchema = z.object({
  id: z.string().min(1, "ID de usuario requerido"),  // ❌ Inline schema
});
```

### Comparación con Patrón Correcto

**`package-definitions/schemas.ts`:**
```typescript
export const deletePackageDefSchema = z.object({
  id: z.string(),  // ✅ Schema exportado desde schemas.ts
});
```

**`packages/schemas.ts`:**
```typescript
export const deletePackageSchema = z.object({
  packageId: z.string().uuid(),  // ✅ Schema exportado desde schemas.ts
});
```

### Impacto

- ⚠️ **Inconsistencia de ubicación:** Otros módulos exportan desde `schemas.ts`
- ⚠️ **No reutilizable:** No se puede importar en otros archivos
- ⚠️ **Dificulta testing:** No se puede validar el schema independientemente

### Solución Requerida

**1. Mover schema a `schemas.ts`:**
```typescript
// schemas.ts
export const deleteUserSchema = z.object({
  userId: z.string().uuid(),  // ✅ También corregir naming
});

export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
```

**2. Importar en action:**
```typescript
// delete-user.ts
import { deleteUserSchema, type DeleteUserInput } from "../schemas";

export async function deleteUser(
  data: DeleteUserInput,
): Promise<ActionResult<User>> {
  const result = deleteUserSchema.safeParse(data);
  // ...
}
```

---

## ✅ Aspectos Correctos (No Requieren Cambios)

### 1. Archivo `utils.ts` Existe y Está Bien Estructurado

**`utils.ts`:**
```typescript
export function getCreateUserDefaults(): CreateUserFormValues {
  return {
    name: "",
    email: "",
    role: "Viewer",
    position: "Otro",
    password: "",
    confirmPassword: "",
  };
}

export function getUpdateUserDefaults(user: UserData): UpdateUserFormValues {
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    position: user.position,
    password: "",
    confirmPassword: "",
  };
}
```

✅ **Correcto:** Sigue el patrón de `packages/utils.ts`

---

### 2. Dialogs Usan Utils Correctamente

**`create-user-dialog.tsx` (L53-56):**
```typescript
const form = useForm<CreateUserFormValues>({
  resolver: zodResolver(createUserFormSchema),
  defaultValues: getCreateUserDefaults(),  // ✅ Usa utility
});
```

**`edit-user-dialog.tsx` (L58-61):**
```typescript
const form = useForm<UpdateUserFormValues>({
  resolver: zodResolver(updateUserFormSchema),
  defaultValues: getUpdateUserDefaults(user),  // ✅ Usa utility
});
```

✅ **Correcto:** Sigue el patrón de `packages`

---

### 3. Type Safety Completo en Handlers

**`create-user-dialog.tsx` (L58):**
```typescript
function onSubmit(values: CreateUserFormValues) {  // ✅ Tipo específico
  startTransition(async () => {
    const result = await createUser(values);  // ✅ No desestructura innecesariamente
    // ...
  });
}
```

**`edit-user-dialog.tsx` (L63):**
```typescript
function onSubmit(values: UpdateUserFormValues) {  // ✅ Tipo específico
  startTransition(async () => {
    const result = await updateUser({
      id: user.id,  // ⚠️ Debería ser userId después del fix
      data: values,
    });
    // ...
  });
}
```

✅ **Correcto:** No usa `any`, tiene type safety completo

---

### 4. Props Bien Nombradas

**`edit-user-dialog.tsx` (L45-49):**
```typescript
interface EditUserDialogProps {
  user: UserData;  // ✅ Usa nombre completo "user"
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
```

✅ **Correcto:** Usa nombre completo de entidad, no abreviación

---

## 📋 Plan de Acción

### Fase 1: Schemas

**Task 1.1: Mover `deleteUserSchema` a `schemas.ts`**
- [ ] Agregar schema a `schemas.ts`
- [ ] Exportar tipo `DeleteUserInput`
- [ ] Actualizar import en `delete-user.ts`

**Task 1.2: Renombrar `id` → `userId` en schemas**
- [ ] Actualizar `updateUserActionSchema`: `id` → `userId`
- [ ] Actualizar `deleteUserSchema`: `id` → `userId`
- [ ] Regenerar tipos TypeScript

---

### Fase 2: Componentes

**Task 2.1: Actualizar `edit-user-dialog.tsx`**
- [ ] Cambiar llamada al action: `id: user.id` → `userId: user.id`

**Task 2.2: Actualizar `delete-user-dialog.tsx`**
- [ ] Cambiar llamada al action: `{ id: userId }` → `{ userId }`

---

### Fase 3: Testing

**Task 3.1: Verificar Build**
- [ ] `pnpm tsc --noEmit`
- [ ] `pnpm build`

**Task 3.2: Testing Manual**
- [ ] Crear usuario
- [ ] Editar usuario
- [ ] Eliminar usuario

---

## 🎯 Criterios de Éxito

El módulo `users` se considera **completamente consistente** cuando:

1. ✅ Todos los schemas usan `userId` en lugar de `id`
2. ✅ `deleteUserSchema` está en `schemas.ts`, no inline
3. ✅ Dialogs usan `userId` en llamadas a actions
4. ✅ Build pasa sin errores
5. ✅ Testing manual exitoso

**NOTA:** No es necesario cambiar el return type de las actions, ya que `void` es el patrón correcto del proyecto.

---

## 📚 Referencias

- **Naming Conventions:** `docs/architecture/naming-id.md`
- **Módulo de Referencia:** `src/modules/packages/`
- **Patrón ActionResult:** `src/types/index.ts`
- **Service Pattern:** `src/modules/users/services/user-management.service.ts`

---

## 🔄 Diferencias con `package-definitions`

| Aspecto | `users` | `package-definitions` |
|---------|---------|----------------------|
| `utils.ts` | ✅ Existe | ❌ No existe |
| Dialogs usan utils | ✅ Sí | ❌ No |
| Type safety | ✅ Completo | ❌ Usa `any` |
| Actions retornan entities | ❌ No | ⚠️ Solo `create` |
| Naming IDs | ❌ Usa `id` | ❌ Usa `id` |
| Schema location | ⚠️ Delete inline | ✅ Todos en schemas.ts |

**Conclusión:** `users` está **más cerca** del patrón ideal que `package-definitions`, pero aún requiere correcciones.
