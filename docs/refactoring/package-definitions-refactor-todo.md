# Package Definitions - Refactor To-Do

**Fecha de inicio:** 2026-02-11  
**Objetivo:** Alinear módulo `package-definitions` con patrones de `packages`  
**Documento de referencia:** `package-definitions-consistency-audit.md`

---

## 🎯 Objetivo General

Refactorizar el módulo `package-definitions` para que siga exactamente los mismos patrones arquitectónicos que el módulo `packages`, incluyendo:
- Naming conventions (`{entity}Id` en schemas)
- Desestructuración en dialogs
- Actions que retornan entities
- Archivo `utils.ts` con helpers
- Type safety completo

---

## 📊 Estado Actual

- ✅ `create-package-def.ts` - Retorna `PackageDefinition`
- ❌ `update-package-def.ts` - Retorna `void`
- ❌ `delete-package-definition.ts` - Retorna `void`
- ❌ `toggle-package-status.ts` - Retorna `void`
- ❌ `schemas.ts` - Usa `id` genérico
- ❌ `utils.ts` - No existe
- ❌ Dialogs - No desestructuran, usan `any`

---

## 🔄 Fase 1: Infraestructura Base

### ✅ Task 1.1: Crear archivo `utils.ts`

**Ubicación:** `src/modules/package-definitions/utils.ts`

**Contenido:**
```typescript
import type { PackageDefinition } from "@/core/db/generated/prisma/client";
import type { CreatePackageDefInput, UpdatePackageDefInput } from "./schemas";

/**
 * Retorna los valores por defecto para el formulario de creación de Package Definition.
 */
export function getCreatePackageDefDefaults(): CreatePackageDefInput {
  return {
    id: "",
    name: "",
    sessions: 1,
    price: 0,
    description: "",
  };
}

/**
 * Retorna los valores por defecto para el formulario de edición de Package Definition.
 * Transforma los datos de la entidad en valores seguros para el formulario.
 */
export function getUpdatePackageDefDefaults(
  packageDef: PackageDefinition
): UpdatePackageDefInput {
  return {
    packageDefId: packageDef.id,
    name: packageDef.name,
    price: packageDef.price,
    status: packageDef.status as "Activo" | "Inactivo",
    description: packageDef.description || "",
  };
}
```

**Checklist:**
- [ ] Crear archivo `src/modules/package-definitions/utils.ts`
- [ ] Implementar `getCreatePackageDefDefaults()`
- [ ] Implementar `getUpdatePackageDefDefaults(packageDef)`
- [ ] Importar tipos necesarios desde `schemas.ts` y Prisma
- [ ] Verificar que compila sin errores

---

### ✅ Task 1.2: Actualizar `schemas.ts` con naming correcto

**Ubicación:** `src/modules/package-definitions/schemas.ts`

**Cambios necesarios:**

```typescript
// ❌ ANTES
export const updatePackageDefSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "El nombre es requerido"),
  price: z.coerce.number().min(0, "El precio no puede ser negativo"),
  status: z.enum(["Activo", "Inactivo"]),
  description: z.string().optional(),
});

export const deletePackageDefSchema = z.object({
  id: z.string(),
});

export const togglePackageDefSchema = z.object({
  id: z.string(),
});

// ✅ DESPUÉS
export const updatePackageDefSchema = z.object({
  packageDefId: z.string(),  // ← Cambio aquí
  name: z.string().min(1, "El nombre es requerido"),
  price: z.coerce.number().min(0, "El precio no puede ser negativo"),
  status: z.enum(["Activo", "Inactivo"]),
  description: z.string().optional(),
});

export const deletePackageDefSchema = z.object({
  packageDefId: z.string(),  // ← Cambio aquí
});

export const togglePackageDefSchema = z.object({
  packageDefId: z.string(),  // ← Cambio aquí
});
```

**Checklist:**
- [ ] Renombrar `id` → `packageDefId` en `updatePackageDefSchema`
- [ ] Renombrar `id` → `packageDefId` en `deletePackageDefSchema`
- [ ] Renombrar `id` → `packageDefId` en `togglePackageDefSchema`
- [ ] Verificar que los tipos TypeScript se actualizan correctamente
- [ ] **NOTA:** Esto causará errores en archivos que usan estos schemas (se arreglan en fases siguientes)

---

## 🔄 Fase 2: Server Actions

### ✅ Task 2.1: Actualizar `update-package-def.ts`

**Ubicación:** `src/modules/package-definitions/actions/update-package-def.ts`

**Cambios necesarios:**

```typescript
// ❌ ANTES
export async function updatePackageDef(
  data: UpdatePackageDefInput,
): Promise<ActionResult<void>> {
  // ...
  const { id, name, price, status, description } = result.data;
  
  await prisma.packageDefinition.update({
    where: { id },
    data: {
      name,
      price,
      status,
      description: description || null,
    },
  });
  
  revalidateTag("package-definitions", { expire: 0 });
  return { success: true, data: undefined };
}

// ✅ DESPUÉS
export async function updatePackageDef(
  data: UpdatePackageDefInput,
): Promise<ActionResult<PackageDefinition>> {
  // ...
  const { packageDefId, name, price, status, description } = result.data;
  
  const pkg = await prisma.packageDefinition.update({
    where: { id: packageDefId },
    data: {
      name,
      price,
      status,
      description: description || null,
    },
  });
  
  revalidateTag("package-definitions", { expire: 0 } as any);
  return { success: true, data: pkg };
}
```

**Checklist:**
- [ ] Importar tipo `PackageDefinition` desde Prisma
- [ ] Cambiar return type: `Promise<ActionResult<void>>` → `Promise<ActionResult<PackageDefinition>>`
- [ ] Actualizar desestructuración: `id` → `packageDefId`
- [ ] Capturar resultado de `prisma.packageDefinition.update()` en `pkg`
- [ ] Cambiar return: `data: undefined` → `data: pkg`
- [ ] Actualizar `where: { id }` → `where: { id: packageDefId }`
- [ ] Verificar que compila sin errores

---

### ✅ Task 2.2: Actualizar `delete-package-definition.ts`

**Ubicación:** `src/modules/package-definitions/actions/delete-package-definition.ts`

**Patrón a seguir:**
```typescript
export async function deletePackageDef(
  data: DeletePackageDefInput,
): Promise<ActionResult<PackageDefinition>> {
  const result = deletePackageDefSchema.safeParse(data);
  
  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }
  
  try {
    await validateAdmin();
    
    const { packageDefId } = result.data;
    
    // Verificar que existe
    const existing = await prisma.packageDefinition.findUnique({
      where: { id: packageDefId },
    });
    
    if (!existing) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }
    
    const pkg = await prisma.packageDefinition.delete({
      where: { id: packageDefId },
    });
    
    revalidateTag("package-definitions", { expire: 0 } as any);
    return { success: true, data: pkg };
  } catch (error) {
    return handleActionError(error);
  }
}
```

**Checklist:**
- [ ] Importar tipo `PackageDefinition` desde Prisma
- [ ] Cambiar return type: `Promise<ActionResult<void>>` → `Promise<ActionResult<PackageDefinition>>`
- [ ] Actualizar desestructuración: `id` → `packageDefId`
- [ ] Capturar resultado de `prisma.packageDefinition.delete()` en `pkg`
- [ ] Cambiar return: `data: undefined` → `data: pkg`
- [ ] Actualizar `where: { id }` → `where: { id: packageDefId }`
- [ ] Verificar que compila sin errores

---

### ✅ Task 2.3: Actualizar `toggle-package-status.ts`

**Ubicación:** `src/modules/package-definitions/actions/toggle-package-status.ts`

**Patrón a seguir:**
```typescript
export async function togglePackageStatus(
  data: TogglePackageDefInput,
): Promise<ActionResult<PackageDefinition>> {
  const result = togglePackageDefSchema.safeParse(data);
  
  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }
  
  try {
    await validateAdmin();
    
    const { packageDefId } = result.data;
    
    // Obtener estado actual
    const current = await prisma.packageDefinition.findUnique({
      where: { id: packageDefId },
      select: { status: true },
    });
    
    if (!current) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }
    
    const newStatus = current.status === "Activo" ? "Inactivo" : "Activo";
    
    const pkg = await prisma.packageDefinition.update({
      where: { id: packageDefId },
      data: { status: newStatus },
    });
    
    revalidateTag("package-definitions", { expire: 0 } as any);
    return { success: true, data: pkg };
  } catch (error) {
    return handleActionError(error);
  }
}
```

**Checklist:**
- [ ] Importar tipo `PackageDefinition` desde Prisma
- [ ] Cambiar return type: `Promise<ActionResult<void>>` → `Promise<ActionResult<PackageDefinition>>`
- [ ] Actualizar desestructuración: `id` → `packageDefId`
- [ ] Capturar resultado de `prisma.packageDefinition.update()` en `pkg`
- [ ] Cambiar return: `data: undefined` → `data: pkg`
- [ ] Actualizar todos los `where: { id }` → `where: { id: packageDefId }`
- [ ] Verificar que compila sin errores

---

## 🔄 Fase 3: Componentes - Dialogs

### ✅ Task 3.1: Actualizar `create-package-def-dialog.tsx`

**Ubicación:** `src/modules/package-definitions/components/dialogs/create-package-def-dialog.tsx`

**Cambios necesarios:**

```typescript
// ❌ ANTES
import { createPackageDefSchema, type CreatePackageDefInput } from "../../schemas";

const form = useForm({
  resolver: zodResolver(createPackageDefSchema),
  defaultValues: {
    id: "",
    name: "",
    sessions: 1,
    price: 0,
    description: "",
  },
});

const onSubmit = (data: any) => {
  startTransition(async () => {
    const result = await createPackageDef(data);
    
    if (result.success) {
      toast.success("Tipo de paquete creado correctamente");
      onOpenChange(false);
      form.reset();
    } else {
      toast.error(result.error);
    }
  });
};

// ✅ DESPUÉS
import { createPackageDefSchema, type CreatePackageDefInput } from "../../schemas";
import { getCreatePackageDefDefaults } from "../../utils";

const form = useForm<CreatePackageDefInput>({
  resolver: zodResolver(createPackageDefSchema),
  defaultValues: getCreatePackageDefDefaults(),
});

function onSubmit(data: CreatePackageDefInput) {
  startTransition(async () => {
    const { id, name, sessions, price, description } = data;
    
    const result = await createPackageDef({
      id,
      name,
      sessions,
      price,
      description,
    });
    
    if (result.success) {
      toast.success("Tipo de paquete creado correctamente");
      onOpenChange(false);
      form.reset(getCreatePackageDefDefaults());
    } else {
      toast.error(result.error);
    }
  });
}
```

**Checklist:**
- [ ] Importar `getCreatePackageDefDefaults` desde `../../utils`
- [ ] Agregar tipo genérico a `useForm`: `useForm<CreatePackageDefInput>`
- [ ] Reemplazar `defaultValues` hardcodeados con `getCreatePackageDefDefaults()`
- [ ] Cambiar tipo de `onSubmit`: `(data: any)` → `function onSubmit(data: CreatePackageDefInput)`
- [ ] Desestructurar datos: `const { id, name, sessions, price, description } = data;`
- [ ] Pasar datos desestructurados al action
- [ ] Actualizar `form.reset()` → `form.reset(getCreatePackageDefDefaults())`
- [ ] Verificar que compila sin errores

---

### ✅ Task 3.2: Actualizar `edit-package-def-dialog.tsx`

**Ubicación:** `src/modules/package-definitions/components/dialogs/edit-package-def-dialog.tsx`

**Cambios necesarios:**

```typescript
// ❌ ANTES
import { updatePackageDefSchema, type UpdatePackageDefInput, type PackageDef } from "../../schemas";

interface EditPackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pkg: PackageDef;
}

export function EditPackageDefDialog({
  open,
  onOpenChange,
  pkg,
}: EditPackageDefDialogProps) {
  const form = useForm({
    resolver: zodResolver(updatePackageDefSchema),
    defaultValues: {
      id: pkg.id,
      name: pkg.name,
      price: pkg.price,
      status: pkg.status as "Activo" | "Inactivo",
      description: pkg.description || "",
    },
  });
  
  useEffect(() => {
    if (open) {
      form.reset({
        id: pkg.id,
        name: pkg.name,
        price: pkg.price,
        status: pkg.status as "Activo" | "Inactivo",
        description: pkg.description || "",
      });
    }
  }, [open, pkg, form]);
  
  const onSubmit = (data: any) => {
    startTransition(async () => {
      const result = await updatePackageDef(data);
      
      if (result.success) {
        toast.success("Paquete actualizado correctamente");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  };
}

// ✅ DESPUÉS
import type { PackageDefinition } from "@/core/db/generated/prisma/client";
import { updatePackageDefSchema, type UpdatePackageDefInput } from "../../schemas";
import { getUpdatePackageDefDefaults } from "../../utils";

interface EditPackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageDef: {
    id: string;
    name: string;
    price: number;
    status: string;
    description: string | null;
    sessions: number;
  };
}

export function EditPackageDefDialog({
  open,
  onOpenChange,
  packageDef,
}: EditPackageDefDialogProps) {
  const form = useForm<UpdatePackageDefInput>({
    resolver: zodResolver(updatePackageDefSchema),
    defaultValues: getUpdatePackageDefDefaults(packageDef as PackageDefinition),
  });
  
  useEffect(() => {
    if (open) {
      form.reset(getUpdatePackageDefDefaults(packageDef as PackageDefinition));
    }
  }, [open, packageDef, form]);
  
  function onSubmit(data: UpdatePackageDefInput) {
    startTransition(async () => {
      const { name, price, status, description } = data;
      
      const result = await updatePackageDef({
        packageDefId: packageDef.id,
        name,
        price,
        status,
        description,
      });
      
      if (result.success) {
        toast.success("Paquete actualizado correctamente");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }
}
```

**Checklist:**
- [ ] Importar `PackageDefinition` desde Prisma
- [ ] Importar `getUpdatePackageDefDefaults` desde `../../utils`
- [ ] Cambiar prop: `pkg: PackageDef` → `packageDef: { id, name, ... }`
- [ ] Agregar tipo genérico a `useForm`: `useForm<UpdatePackageDefInput>`
- [ ] Reemplazar `defaultValues` hardcodeados con `getUpdatePackageDefDefaults(packageDef)`
- [ ] Actualizar `useEffect` para usar `getUpdatePackageDefDefaults(packageDef)`
- [ ] Cambiar tipo de `onSubmit`: `(data: any)` → `function onSubmit(data: UpdatePackageDefInput)`
- [ ] Desestructurar datos: `const { name, price, status, description } = data;`
- [ ] Pasar `packageDefId: packageDef.id` al action
- [ ] Actualizar todas las referencias de `pkg` → `packageDef`
- [ ] Verificar que compila sin errores

---

### ✅ Task 3.3: Actualizar `delete-package-def-dialog.tsx`

**Ubicación:** `src/modules/package-definitions/components/dialogs/delete-package-def-dialog.tsx`

**Cambios necesarios:**

```typescript
// Actualizar la llamada al action para usar packageDefId
const result = await deletePackageDef({
  packageDefId: packageDefId,  // ← Cambio de "id" a "packageDefId"
});
```

**Checklist:**
- [ ] Buscar la llamada a `deletePackageDef()`
- [ ] Actualizar parámetro: `{ id: ... }` → `{ packageDefId: ... }`
- [ ] Verificar que compila sin errores

---

## 🔄 Fase 4: Actualizar Consumers

### ✅ Task 4.1: Buscar y actualizar todos los usos de los dialogs

**Comando de búsqueda:**
```bash
grep -r "EditPackageDefDialog" src/modules/package-definitions/
grep -r "CreatePackageDefDialog" src/modules/package-definitions/
grep -r "DeletePackageDefDialog" src/modules/package-definitions/
```

**Para cada uso encontrado:**

```typescript
// ❌ ANTES
<EditPackageDefDialog
  pkg={selectedPackage}
  open={isEditOpen}
  onOpenChange={setIsEditOpen}
/>

// ✅ DESPUÉS
<EditPackageDefDialog
  packageDef={{
    id: selectedPackage.id,
    name: selectedPackage.name,
    price: selectedPackage.price,
    status: selectedPackage.status,
    description: selectedPackage.description,
    sessions: selectedPackage.sessions,
  }}
  open={isEditOpen}
  onOpenChange={setIsEditOpen}
/>
```

**Checklist:**
- [ ] Buscar todos los usos de `EditPackageDefDialog`
- [ ] Actualizar prop: `pkg={...}` → `packageDef={{ id, name, ... }}`
- [ ] Buscar todos los usos de `deletePackageDef` action
- [ ] Actualizar llamadas: `{ id }` → `{ packageDefId }`
- [ ] Buscar todos los usos de `togglePackageStatus` action
- [ ] Actualizar llamadas: `{ id }` → `{ packageDefId }`
- [ ] Verificar que compila sin errores

---

## 🔄 Fase 5: Testing y Validación

### ✅ Task 5.1: Verificar Build

**Comandos:**
```bash
pnpm build
```

**Checklist:**
- [ ] Ejecutar `pnpm build`
- [ ] Verificar que no hay errores de TypeScript
- [ ] Verificar que no hay errores de linting
- [ ] Verificar que el build completa exitosamente

---

### ✅ Task 5.2: Testing Manual

**Escenarios a probar:**

1. **Crear Package Definition**
   - [ ] Abrir dialog de creación
   - [ ] Llenar formulario con datos válidos
   - [ ] Verificar que se crea correctamente
   - [ ] Verificar que aparece en la lista
   - [ ] Verificar toast de éxito

2. **Editar Package Definition**
   - [ ] Abrir dialog de edición
   - [ ] Verificar que los datos se cargan correctamente
   - [ ] Modificar campos
   - [ ] Guardar cambios
   - [ ] Verificar que se actualiza correctamente
   - [ ] Verificar toast de éxito

3. **Eliminar Package Definition**
   - [ ] Abrir dialog de eliminación
   - [ ] Confirmar eliminación
   - [ ] Verificar que se elimina correctamente
   - [ ] Verificar que desaparece de la lista
   - [ ] Verificar toast de éxito

4. **Toggle Status**
   - [ ] Cambiar status de Activo → Inactivo
   - [ ] Verificar que se actualiza correctamente
   - [ ] Cambiar status de Inactivo → Activo
   - [ ] Verificar que se actualiza correctamente
   - [ ] Verificar toast de éxito

5. **Validaciones**
   - [ ] Intentar crear con ID duplicado
   - [ ] Intentar crear con campos vacíos
   - [ ] Verificar mensajes de error apropiados

---

### ✅ Task 5.3: Verificar Consistencia Final

**Checklist de consistencia:**

- [ ] ✅ Existe archivo `utils.ts` con helpers
- [ ] ✅ Todos los schemas usan `packageDefId` en lugar de `id`
- [ ] ✅ Todas las actions retornan `PackageDefinition`, no `void`
- [ ] ✅ Todos los handlers tienen tipos específicos, no `any`
- [ ] ✅ Todas las props con objetos usan `id` dentro del objeto
- [ ] ✅ Todos los dialogs desestructuran datos antes de llamar actions
- [ ] ✅ Estructura de archivos coincide con módulo `packages`
- [ ] ✅ Naming conventions son consistentes
- [ ] ✅ Patrones de código son idénticos

---

## 📚 Referencias

- **Audit Document:** `docs/refactoring/package-definitions-consistency-audit.md`
- **Naming Conventions:** `docs/architecture/naming-id.md`
- **Módulo de Referencia:** `src/modules/packages/`
- **Patrón ActionResult:** `src/types/index.ts`

---

## ⚠️ Notas Importantes

1. **Orden de ejecución:** Seguir las fases en orden para evitar errores de compilación
2. **Breaking changes:** La Fase 1.2 (schemas) causará errores hasta completar Fase 2 y 3
3. **Testing:** No pasar a la siguiente fase sin verificar que la actual funciona
4. **Commits:** Hacer commit después de cada fase completada
5. **Rollback:** Si algo falla, revertir la fase completa antes de continuar

---

## ✅ Progreso General

- [ ] **Fase 1:** Infraestructura Base (0/2 tasks)
- [ ] **Fase 2:** Server Actions (0/3 tasks)
- [ ] **Fase 3:** Componentes (0/3 tasks)
- [ ] **Fase 4:** Consumers (0/1 tasks)
- [ ] **Fase 5:** Testing (0/3 tasks)

**Total:** 0/12 tasks completadas (0%)

---

## 🎉 Criterio de Éxito

El refactor se considera completo cuando:

1. ✅ Todos los checkboxes están marcados
2. ✅ `pnpm build` pasa sin errores
3. ✅ Todos los tests manuales pasan
4. ✅ La estructura de `package-definitions/` es idéntica a `packages/`
5. ✅ No hay diferencias en patrones entre ambos módulos
