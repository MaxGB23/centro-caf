# Package Definitions - Refactor To-Do

**Fecha de inicio:** 2026-02-11  
**Objetivo:** Alinear módulo `package-definitions` con patrones de `packages`  
**Documento de referencia:** `package-definitions-consistency-audit.md`

---

## 🎯 Objetivo General

Refactorizar el módulo `package-definitions` para seguir los patrones del proyecto:
- Naming conventions (`{entity}Id` en schemas)
- Desestructuración en dialogs
- Archivo `utils.ts` con helpers
- Type safety completo
- **Preservar lógica de negocio crítica** (warning pattern en delete)

**⚠️ NOTA IMPORTANTE:** 
- DELETE actions retornan `void` (patrón del proyecto, incluso con warning)
- UPDATE actions pueden retornar `void` o entity según necesidad
- CREATE actions retornan entity (para flexibilidad futura)

---

## 📊 Estado Actual

- ✅ `create-package-def.ts` - Retorna `PackageDefinition` ✅ Correcto
- ⚠️ `update-package-def.ts` - Retorna `void` (verificar si necesita entity)
- ✅ `delete-package-definition.ts` - Retorna `void` con warning ✅ Correcto
- ⚠️ `toggle-package-status.ts` - Retorna `void` (verificar si necesita entity)
- ❌ `schemas.ts` - Usa `id` genérico
- ❌ `utils.ts` - No existe
- ❌ Dialogs - No desestructuran, usan `any`

---

## 🔄 Fase 1: Infraestructura Base

### ⚠️ IMPORTANTE: Orden de Ejecución

**PRIMERO:** Task 1.1 (schemas) → **DESPUÉS:** Task 1.2 (utils)

**Razón:** `utils.ts` depende de los tipos generados por los schemas actualizados (`UpdatePackageDefInput` con `packageDefId`).

---

### ✅ Task 1.1: Actualizar `schemas.ts` con naming correcto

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
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar (habrá errores temporales, es esperado)
- [ ] **NOTA:** Esto causará errores en archivos que usan estos schemas (se arreglan en fases siguientes)

---

### ✅ Task 1.2: Crear archivo `utils.ts`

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
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar que compila sin errores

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
import type { PackageDefinition } from "@/core/db/generated/prisma/client";
// ... otros imports

export async function updatePackageDef(
  data: UpdatePackageDefInput,
): Promise<ActionResult<PackageDefinition>> {
  // ...
  const { packageDefId, name, price, status, description } = result.data;
  
  // Validar que existe antes de actualizar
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
- [ ] Importar tipo `PackageDefinition` desde `@/core/db/generated/prisma/client`
- [ ] Cambiar return type: `Promise<ActionResult<void>>` → `Promise<ActionResult<PackageDefinition>>`
- [ ] Actualizar desestructuración: `id` → `packageDefId`
- [ ] **AGREGAR** validación de existencia con `findUnique`
- [ ] **AGREGAR** return con error si no existe
- [ ] Capturar resultado de `prisma.packageDefinition.update()` en `pkg`
- [ ] Cambiar return: `data: undefined` → `data: pkg`
- [ ] Actualizar `where: { id }` → `where: { id: packageDefId }`
- [ ] Agregar `as any` a `revalidateTag` (implementación custom del proyecto)
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar que compila sin errores

---

### ✅ Task 2.2: Actualizar `delete-package-definition.ts`

**Ubicación:** `src/modules/package-definitions/actions/delete-package-definition.ts`

**⚠️ IMPORTANTE: Mantener Validación de Negocio**

El archivo actual tiene validación crítica que **NO se debe perder**. Esta validación previene eliminar package definitions que están siendo usados por clientes.

**Patrón a seguir:**
```typescript
import type { PackageDefinition } from "@/core/db/generated/prisma/client";
// ... otros imports

export async function deletePackageDefinition(
  data: DeletePackageDefInput,
): Promise<ActionResult<void>> {  // ✅ void (patrón del proyecto)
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
    
    // ✅ MANTENER: Validación de uso en ClientPackage
    const usageCount = await prisma.clientPackage.count({
      where: { packageType: packageDefId },
    });
    
    // ✅ MANTENER: Bloquear eliminación si está en uso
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
    
    await prisma.packageDefinition.delete({
      where: { id: packageDefId },
    });
    
    revalidateTag("package-definitions", { expire: 0 } as any);
    return { success: true, data: undefined };  // ✅ void
  } catch (error) {
    return handleActionError(error);
  }
}
```

**Checklist:**
- [ ] **NO cambiar** return type (debe seguir siendo `Promise<ActionResult<void>>`)
- [ ] **NO importar** `PackageDefinition` (no se necesita)
- [ ] Actualizar desestructuración: `id` → `packageDefId`
- [ ] **MANTENER** validación de `usageCount` con `prisma.clientPackage.count()`
- [ ] **MANTENER** return con `warning` si `usageCount > 0`
- [ ] **MANTENER** estructura de warning con `data: { inUse, affectedClients }`
- [ ] Agregar validación de existencia con `findUnique`
- [ ] Capturar resultado de `prisma.packageDefinition.delete()` en `pkg`
- [ ] Cambiar return: `data: undefined` → `data: pkg`
- [ ] Actualizar todos los `where: { id }` → `where: { id: packageDefId }`
- [ ] Agregar `as any` a `revalidateTag`
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar que compila sin errores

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
2. **Breaking changes:** La Fase 1.1 (schemas) causará errores hasta completar Fase 2 y 3
3. **Testing:** No pasar a la siguiente fase sin verificar que la actual funciona
4. **Commits:** Hacer commit después de cada fase completada
5. **Rollback:** Ver estrategia detallada abajo

---

## 🔄 Estrategia de Rollback

Si una fase falla o encuentras problemas:

### Paso 1: NO Continuar

**DETENTE** inmediatamente. No intentes continuar a la siguiente fase.

### Paso 2: Diagnosticar el Error

```bash
# Verificar errores de TypeScript
pnpm tsc --noEmit

# Verificar errores de build
pnpm build

# Ver estado de git
git status
git diff
```

### Paso 3: Opciones de Rollback

#### Opción A: Descartar Cambios (Recomendada si no has hecho commit)

```bash
# Ver qué archivos han cambiado
git status

# Descartar TODOS los cambios
git checkout -- .
git clean -fd

# Verificar que volvió al estado anterior
pnpm build
```

#### Opción B: Revertir Commits (Si ya hiciste commit)

```bash
# Ver historial de commits
git log --oneline -5

# Revertir el último commit (mantiene historial)
git revert HEAD

# O revertir commit específico
git revert <commit-hash>

# Verificar que funciona
pnpm build
```

#### Opción C: Reset Hard (Solo si estás seguro)

```bash
# ⚠️ PELIGRO: Esto elimina cambios permanentemente
# Ver a dónde vas a resetear
git log --oneline -5

# Resetear al commit anterior
git reset --hard HEAD~1

# O resetear a commit específico
git reset --hard <commit-hash>

# Verificar
pnpm build
```

### Paso 4: Verificar Rollback Exitoso

```bash
# Debe pasar sin errores
pnpm tsc --noEmit
pnpm build

# Verificar que dev server funciona
pnpm dev
```

### Paso 5: Analizar Qué Salió Mal

Antes de reintentar:
- Revisar el error específico
- Verificar que seguiste todos los pasos del checklist
- Consultar el análisis crítico en `package-definitions-todo-analysis.md`
- Considerar pedir ayuda si el error no es claro

---

## 📝 Decisiones de Diseño

### Decisión 1: Naming de IDs en Schemas
**Decisión:** Usar `packageDefId` en lugar de `packageDefinitionId`  
**Razón:** Consistencia con nombres de funciones (`createPackageDef`, `updatePackageDef`)  
**Alternativas consideradas:** `packageDefinitionId` (demasiado largo, verboso)

### Decisión 2: Naming de Props en Componentes
**Decisión:** Usar `packageDef` en lugar de `packageDefinition: pkgDef`  
**Razón:** Más conciso, no es palabra reservada de JavaScript  
**Alternativas consideradas:** `packageDefinition` (muy largo para uso frecuente)

### Decisión 3: Uso de `as any` en revalidateTag
**Decisión:** Usar `as any` para el segundo parámetro de `revalidateTag`  
**Razón:** El proyecto usa una implementación custom/extendida de Next.js que acepta 2 parámetros  
**Contexto:** Los tipos oficiales de Next.js solo aceptan 1 parámetro, pero la implementación del proyecto soporta `{ expire: 0 }`  
**Alternativas consideradas:** Crear type definition custom (overhead innecesario para este caso)

### Decisión 4: Orden de Ejecución Fase 1
**Decisión:** Ejecutar Task 1.1 (schemas) ANTES de Task 1.2 (utils)  
**Razón:** `utils.ts` depende de tipos generados por schemas actualizados  
**Problema evitado:** Dependencia circular que causaría errores de compilación

### Decisión 5: Preservar Lógica de Negocio en Delete
**Decisión:** Mantener validación de `usageCount` en `deletePackageDefinition`  
**Razón:** Previene eliminar package definitions que están siendo usados por clientes  
**Impacto:** Protege integridad referencial de datos  
**Patrón:** Retornar `warning` en lugar de `error` para permitir manejo especial en UI

---

## ✅ Progreso General

- [ ] **Fase 1:** Infraestructura Base (0/2 tasks)
  - [ ] Task 1.1: Actualizar schemas.ts
  - [ ] Task 1.2: Crear utils.ts
- [ ] **Fase 2:** Server Actions (0/3 tasks)
  - [ ] Task 2.1: Actualizar update-package-def.ts
  - [ ] Task 2.2: Actualizar delete-package-definition.ts
  - [ ] Task 2.3: Actualizar toggle-package-status.ts
- [ ] **Fase 3:** Componentes (0/3 tasks)
  - [ ] Task 3.1: Actualizar create-package-def-dialog.tsx
  - [ ] Task 3.2: Actualizar edit-package-def-dialog.tsx
  - [ ] Task 3.3: Actualizar delete-package-def-dialog.tsx
- [ ] **Fase 4:** Consumers (0/1 tasks)
  - [ ] Task 4.1: Actualizar todos los usos de dialogs
- [ ] **Fase 5:** Testing (0/3 tasks)
  - [ ] Task 5.1: Verificar Build
  - [ ] Task 5.2: Testing Manual
  - [ ] Task 5.3: Verificar Consistencia Final

**Total:** 0/12 tasks completadas (0%)

**Tiempo estimado total:** ~2-3 horas

---

# 👥 Users Module - Refactor To-Do

**Fecha de inicio:** 2026-02-12  
**Objetivo:** Alinear módulo `users` con patrones de `packages`  
**Documento de referencia:** `users-consistency-audit.md`

---

## 🎯 Objetivo General

Refactorizar el módulo `users` para corregir las **2 inconsistencias menores** identificadas:
1. Naming de IDs (`id` → `userId`)
2. Schema de delete inline en action

**⚠️ NOTA IMPORTANTE:** El módulo `users` ya sigue correctamente el patrón del proyecto donde delete y update actions retornan `void`. No es necesario cambiar esto.

---

## 📊 Estado Actual - Users Module

- ✅ `create-user.ts` - Retorna `{ userId: string }` (correcto, seguridad)
- ✅ `update-user.ts` - Retorna `void` (correcto, usa warning pattern)
- ✅ `delete-user.ts` - Retorna `void` (correcto, patrón del proyecto)
- ✅ `utils.ts` - Existe y está bien estructurado
- ✅ Dialogs - Usan utils correctamente
- ✅ Type safety - Completo, no usa `any`
- ❌ `schemas.ts` - Usa `id` genérico en `updateUserActionSchema`
- ❌ `delete-user.ts` - Schema inline, no en `schemas.ts`

---

## 🔄 Fase U1: Schemas (Users)

### ✅ Task U1.1: Mover `deleteUserSchema` a `schemas.ts`

**Ubicación origen:** `src/modules/users/actions/delete-user.ts`  
**Ubicación destino:** `src/modules/users/schemas.ts`

**Cambios necesarios:**

**1. Agregar a `schemas.ts`:**
```typescript
// schemas.ts - Agregar al final del archivo

/**
 * Delete User Schema
 */
export const deleteUserSchema = z.object({
  userId: z.string().uuid(),  // ✅ Usar userId, no id
});

export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
```

**2. Actualizar `delete-user.ts`:**
```typescript
// ❌ ANTES
import { z } from "zod";

const deleteUserSchema = z.object({
  id: z.string().min(1, "ID de usuario requerido"),
});

export async function deleteUser(
  data: z.infer<typeof deleteUserSchema>,
): Promise<ActionResult<void>> {
  // ...
}

// ✅ DESPUÉS
import { deleteUserSchema, type DeleteUserInput } from "../schemas";

export async function deleteUser(
  data: DeleteUserInput,
): Promise<ActionResult<User>> {  // Cambio en Task U2.2
  // ...
}
```

**Checklist:**
- [ ] Agregar `deleteUserSchema` a `schemas.ts` con `userId`
- [ ] Exportar tipo `DeleteUserInput`
- [ ] Eliminar schema inline de `delete-user.ts`
- [ ] Importar schema desde `../schemas`
- [ ] Actualizar tipo de parámetro a `DeleteUserInput`
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

### ✅ Task U1.2: Renombrar `id` → `userId` en `updateUserActionSchema`

**Ubicación:** `src/modules/users/schemas.ts`

**Cambios necesarios:**

```typescript
// ❌ ANTES
export const updateUserActionSchema = z.object({
  id: z.string().uuid().or(z.string()),
  data: updateUserFormSchema,
});

// ✅ DESPUÉS
export const updateUserActionSchema = z.object({
  userId: z.string().uuid(),  // ✅ Cambio aquí
  data: updateUserFormSchema,
});
```

**Checklist:**
- [ ] Renombrar `id` → `userId` en `updateUserActionSchema`
- [ ] Simplificar validación: `.uuid()` (remover `.or(z.string())`)
- [ ] Verificar que tipo `UpdateUserActionInput` se actualiza automáticamente
- [ ] Ejecutar `pnpm tsc --noEmit` (habrá errores temporales, es esperado)

---

## 🔄 Fase U2: Componentes (Users)

### ✅ Task U2.1: Actualizar `edit-user-dialog.tsx`

**Ubicación:** `src/modules/users/components/dialogs/edit-user-dialog.tsx`

**Cambios necesarios:**

```typescript
// ❌ ANTES (L65-68)
const result = await updateUser({
  id: user.id,  // ❌ Debería ser userId
  data: values,
});

// ✅ DESPUÉS
const result = await updateUser({
  userId: user.id,  // ✅ Cambio aquí
  data: values,
});
```

**Checklist:**
- [ ] Buscar llamada a `updateUser()`
- [ ] Cambiar parámetro: `id: user.id` → `userId: user.id`
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

### ✅ Task U2.2: Actualizar `delete-user-dialog.tsx`

**Ubicación:** `src/modules/users/components/dialogs/delete-user-dialog.tsx`

**Cambios necesarios:**

```typescript
// ❌ ANTES (L33)
const result = await deleteUser({ id: userId });

// ✅ DESPUÉS
const result = await deleteUser({ userId });
```

**Checklist:**
- [ ] Buscar llamada a `deleteUser()`
- [ ] Cambiar parámetro: `{ id: userId }` → `{ userId }`
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

## 🔄 Fase U3: Testing (Users)

### ✅ Task U3.1: Verificar Build

**Comandos:**
```bash
pnpm tsc --noEmit
pnpm build
```

**Checklist:**
- [ ] Ejecutar `pnpm tsc --noEmit`
- [ ] Verificar que no hay errores de TypeScript
- [ ] Ejecutar `pnpm build`
- [ ] Verificar que el build completa exitosamente

---

### ✅ Task U3.2: Testing Manual

**Escenarios a probar:**

1. **Crear Usuario**
   - [ ] Abrir dialog de creación
   - [ ] Llenar formulario con datos válidos
   - [ ] Verificar que se crea correctamente
   - [ ] Verificar que aparece en la tabla
   - [ ] Verificar toast de éxito

2. **Editar Usuario**
   - [ ] Abrir dialog de edición
   - [ ] Verificar que los datos se cargan correctamente
   - [ ] Modificar campos (nombre, email, rol, puesto)
   - [ ] Guardar cambios
   - [ ] Verificar que se actualiza correctamente
   - [ ] Verificar toast de éxito

3. **Cambiar Contraseña**
   - [ ] Abrir dialog de edición
   - [ ] Ingresar nueva contraseña
   - [ ] Confirmar contraseña
   - [ ] Guardar cambios
   - [ ] Verificar toast de éxito o warning

4. **Eliminar Usuario**
   - [ ] Abrir dialog de eliminación
   - [ ] Confirmar eliminación
   - [ ] Verificar que se elimina correctamente
   - [ ] Verificar que desaparece de la tabla
   - [ ] Verificar toast de éxito

5. **Validaciones**
   - [ ] Intentar crear con email duplicado
   - [ ] Intentar crear con contraseña débil
   - [ ] Verificar mensajes de error apropiados

---

### ✅ Task U3.3: Verificar Consistencia Final

**Checklist de consistencia:**

- [ ] ✅ `deleteUserSchema` está en `schemas.ts`, no inline
- [ ] ✅ Todos los schemas usan `userId` en lugar de `id`
- [ ] ✅ Dialogs usan `userId` en llamadas a actions
- [ ] ✅ Type safety completo (ya existía)
- [ ] ✅ Utils funcionan correctamente (ya existían)
- [ ] ✅ Actions retornan `void` correctamente (patrón del proyecto)

---

## ✅ Progreso General - Users Module

- [ ] **Fase U1:** Schemas (0/2 tasks)
  - [ ] Task U1.1: Mover deleteUserSchema a schemas.ts
  - [ ] Task U1.2: Renombrar id → userId
- [ ] **Fase U2:** Componentes (0/2 tasks)
  - [ ] Task U2.1: Actualizar edit-user-dialog.tsx
  - [ ] Task U2.2: Actualizar delete-user-dialog.tsx
- [ ] **Fase U3:** Testing (0/3 tasks)
  - [ ] Task U3.1: Verificar Build
  - [ ] Task U3.2: Testing Manual
  - [ ] Task U3.3: Verificar Consistencia Final

**Total:** 0/7 tasks completadas (0%)  
**Tiempo estimado total:** ~1 hora

---

## 🎉 Criterio de Éxito - Package Definitions

El refactor de `package-definitions` se considera completo cuando:

**⚠️ IMPORTANTE:** Esta task requiere modificar también `UserManagementService`

**Cambios necesarios:**

```typescript
// ❌ ANTES
export async function updateUser(
  input: UpdateUserActionInput,
): Promise<ActionResult<void>> {
  // ...
  const { id, data } = result.data;
  
  const serviceResult = await UserManagementService.updateUserAsAdmin(id, {
    // ...
  });
  
  return { success: true, data: undefined };
}

// ✅ DESPUÉS
import type { User } from "@/core/db/generated/prisma/client";

export async function updateUser(
  input: UpdateUserActionInput,
): Promise<ActionResult<User>> {
  // ...
  const { userId, data } = result.data;  // ✅ userId
  
  const updatedUser = await UserManagementService.updateUserAsAdmin(userId, {
    name,
    email,
    password,
    confirmPassword,
    role,
    position,
  });
  
  // Manejar warning si existe
  if (updatedUser?.warning) {
    return {
      success: false,
      warning: updatedUser.warning,
    };
  }
  
  return { success: true, data: updatedUser };  // ✅ Retorna User
}
```

**Checklist:**
- [ ] Importar tipo `User` desde `@/core/db/generated/prisma/client`
- [ ] Cambiar return type: `Promise<ActionResult<void>>` → `Promise<ActionResult<User>>`
- [ ] Actualizar desestructuración: `id` → `userId`
- [ ] Capturar resultado de `updateUserAsAdmin()` en `updatedUser`
- [ ] Cambiar return: `data: undefined` → `data: updatedUser`
- [ ] **NOTA:** Requiere actualizar `UserManagementService` (ver Task U3.1)
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

### ✅ Task U2.2: Actualizar `delete-user.ts`

**Ubicación:** `src/modules/users/actions/delete-user.ts`

**⚠️ IMPORTANTE:** Esta task requiere modificar también `UserManagementService`

**Cambios necesarios:**

```typescript
// ❌ ANTES
export async function deleteUser(
  data: z.infer<typeof deleteUserSchema>,
): Promise<ActionResult<void>> {
  // ...
  const { id } = result.data;
  
  await UserManagementService.deleteUserAsAdmin(id);
  
  return { success: true, data: undefined };
}

// ✅ DESPUÉS
import type { User } from "@/core/db/generated/prisma/client";
import { deleteUserSchema, type DeleteUserInput } from "../schemas";

export async function deleteUser(
  data: DeleteUserInput,
): Promise<ActionResult<User>> {
  const result = deleteUserSchema.safeParse(data);
  
  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }
  
  try {
    await validateAdmin();
    
    const { userId } = result.data;  // ✅ userId
    
    const deletedUser = await UserManagementService.deleteUserAsAdmin(userId);
    
    revalidatePath("/dashboard/administracion/usuarios");
    return { success: true, data: deletedUser };  // ✅ Retorna User
  } catch (error) {
    return handleActionError(error);
  }
}
```

**Checklist:**
- [ ] Importar tipo `User` desde `@/core/db/generated/prisma/client`
- [ ] Importar `deleteUserSchema` y `DeleteUserInput` desde `../schemas`
- [ ] Cambiar return type: `Promise<ActionResult<void>>` → `Promise<ActionResult<User>>`
- [ ] Actualizar desestructuración: `id` → `userId`
- [ ] Capturar resultado de `deleteUserAsAdmin()` en `deletedUser`
- [ ] Cambiar return: `data: undefined` → `data: deletedUser`
- [ ] **NOTA:** Requiere actualizar `UserManagementService` (ver Task U3.2)
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

### ✅ Task U2.3: (Opcional) Actualizar `create-user.ts`

**Ubicación:** `src/modules/users/actions/create-user.ts`

**Objetivo:** Cambiar return type de `{ userId: string }` a `User` para consistencia total

**Cambios necesarios:**

```typescript
// ❌ ANTES
export async function createUser(
  data: CreateUserActionInput,
): Promise<ActionResult<{ userId: string }>> {
  // ...
  const user = await UserManagementService.createUserAsAdmin({
    // ...
  });
  
  return { success: true, data: user };  // user es { userId: string }
}

// ✅ DESPUÉS
import type { User } from "@/core/db/generated/prisma/client";

export async function createUser(
  data: CreateUserActionInput,
): Promise<ActionResult<User>> {
  // ...
  const user = await UserManagementService.createUserAsAdmin({
    // ...
  });
  
  return { success: true, data: user };  // user es User
}
```

**Checklist:**
- [ ] Importar tipo `User` desde `@/core/db/generated/prisma/client`
- [ ] Cambiar return type: `Promise<ActionResult<{ userId: string }>>` → `Promise<ActionResult<User>>`
- [ ] **NOTA:** Requiere actualizar `UserManagementService.createUserAsAdmin()` (ver Task U3.3)
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

## 🔄 Fase U3: Service Layer (Users)

### ✅ Task U3.1: Actualizar `UserManagementService.updateUserAsAdmin()`

**Ubicación:** `src/modules/users/services/user-management.service.ts`

**Objetivo:** Retornar `User` entity en lugar de `void`

**Patrón a seguir:**

```typescript
// ❌ ANTES
async updateUserAsAdmin(
  userId: string,
  data: UpdateUserData
): Promise<void | { warning: Warning }> {
  // ... lógica de actualización
  
  await prisma.user.update({
    where: { id: userId },
    data: { ... },
  });
  
  // No retorna nada
}

// ✅ DESPUÉS
async updateUserAsAdmin(
  userId: string,
  data: UpdateUserData
): Promise<User | { warning: Warning }> {
  // ... lógica de actualización
  
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { ... },
  });
  
  return updatedUser;  // ✅ Retorna User
}
```

**Checklist:**
- [ ] Cambiar return type: `Promise<void | { warning }>` → `Promise<User | { warning }>`
- [ ] Capturar resultado de `prisma.user.update()` en `updatedUser`
- [ ] Retornar `updatedUser` en lugar de `void`
- [ ] Manejar caso de warning (si aplica)
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

### ✅ Task U3.2: Actualizar `UserManagementService.deleteUserAsAdmin()`

**Ubicación:** `src/modules/users/services/user-management.service.ts`

**Objetivo:** Retornar `User` entity en lugar de `void`

**Patrón a seguir:**

```typescript
// ❌ ANTES
async deleteUserAsAdmin(userId: string): Promise<void> {
  await prisma.user.delete({
    where: { id: userId },
  });
  
  // No retorna nada
}

// ✅ DESPUÉS
async deleteUserAsAdmin(userId: string): Promise<User> {
  const deletedUser = await prisma.user.delete({
    where: { id: userId },
  });
  
  return deletedUser;  // ✅ Retorna User
}
```

**Checklist:**
- [ ] Cambiar return type: `Promise<void>` → `Promise<User>`
- [ ] Capturar resultado de `prisma.user.delete()` en `deletedUser`
- [ ] Retornar `deletedUser`
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

### ✅ Task U3.3: (Opcional) Actualizar `UserManagementService.createUserAsAdmin()`

**Ubicación:** `src/modules/users/services/user-management.service.ts`

**Objetivo:** Retornar `User` entity completa en lugar de `{ userId: string }`

**Patrón a seguir:**

```typescript
// ❌ ANTES
async createUserAsAdmin(
  data: CreateUserData
): Promise<{ userId: string }> {
  const user = await prisma.user.create({
    data: { ... },
  });
  
  return { userId: user.id };  // Solo retorna ID
}

// ✅ DESPUÉS
async createUserAsAdmin(
  data: CreateUserData
): Promise<User> {
  const user = await prisma.user.create({
    data: { ... },
  });
  
  return user;  // ✅ Retorna User completo
}
```

**Checklist:**
- [ ] Cambiar return type: `Promise<{ userId: string }>` → `Promise<User>`
- [ ] Cambiar return: `{ userId: user.id }` → `user`
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

## 🔄 Fase U4: Componentes (Users)

### ✅ Task U4.1: Actualizar `edit-user-dialog.tsx`

**Ubicación:** `src/modules/users/components/dialogs/edit-user-dialog.tsx`

**Cambios necesarios:**

```typescript
// ❌ ANTES (L65-68)
const result = await updateUser({
  id: user.id,  // ❌ Debería ser userId
  data: values,
});

// ✅ DESPUÉS
const result = await updateUser({
  userId: user.id,  // ✅ Cambio aquí
  data: values,
});
```

**Checklist:**
- [ ] Buscar llamada a `updateUser()`
- [ ] Cambiar parámetro: `id: user.id` → `userId: user.id`
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

### ✅ Task U4.2: Actualizar `delete-user-dialog.tsx`

**Ubicación:** `src/modules/users/components/dialogs/delete-user-dialog.tsx`

**Cambios necesarios:**

```typescript
// ❌ ANTES (L33)
const result = await deleteUser({ id: userId });

// ✅ DESPUÉS
const result = await deleteUser({ userId });
```

**Checklist:**
- [ ] Buscar llamada a `deleteUser()`
- [ ] Cambiar parámetro: `{ id: userId }` → `{ userId }`
- [ ] Ejecutar `pnpm tsc --noEmit` para verificar

---

## 🔄 Fase U5: Testing (Users)

### ✅ Task U5.1: Verificar Build

**Comandos:**
```bash
pnpm tsc --noEmit
pnpm build
```

**Checklist:**
- [ ] Ejecutar `pnpm tsc --noEmit`
- [ ] Verificar que no hay errores de TypeScript
- [ ] Ejecutar `pnpm build`
- [ ] Verificar que el build completa exitosamente

---

### ✅ Task U5.2: Testing Manual

**Escenarios a probar:**

1. **Crear Usuario**
   - [ ] Abrir dialog de creación
   - [ ] Llenar formulario con datos válidos
   - [ ] Verificar que se crea correctamente
   - [ ] Verificar que aparece en la tabla
   - [ ] Verificar toast de éxito

2. **Editar Usuario**
   - [ ] Abrir dialog de edición
   - [ ] Verificar que los datos se cargan correctamente
   - [ ] Modificar campos (nombre, email, rol, puesto)
   - [ ] Guardar cambios
   - [ ] Verificar que se actualiza correctamente
   - [ ] Verificar toast de éxito

3. **Cambiar Contraseña**
   - [ ] Abrir dialog de edición
   - [ ] Ingresar nueva contraseña
   - [ ] Confirmar contraseña
   - [ ] Guardar cambios
   - [ ] Verificar toast de éxito o warning

4. **Eliminar Usuario**
   - [ ] Abrir dialog de eliminación
   - [ ] Confirmar eliminación
   - [ ] Verificar que se elimina correctamente
   - [ ] Verificar que desaparece de la tabla
   - [ ] Verificar toast de éxito

5. **Validaciones**
   - [ ] Intentar crear con email duplicado
   - [ ] Intentar crear con contraseña débil
   - [ ] Verificar mensajes de error apropiados

---

### ✅ Task U5.3: Verificar Consistencia Final

**Checklist de consistencia:**

- [ ] ✅ `deleteUserSchema` está en `schemas.ts`, no inline
- [ ] ✅ Todos los schemas usan `userId` en lugar de `id`
- [ ] ✅ Todas las actions retornan `User`, no `void`
- [ ] ✅ `UserManagementService` retorna entities
- [ ] ✅ Dialogs usan `userId` en llamadas a actions
- [ ] ✅ Type safety completo (ya existía)
- [ ] ✅ Utils funcionan correctamente (ya existían)
- [ ] ✅ Patrones de código son idénticos a `packages`

---

## ✅ Progreso General - Users Module

- [ ] **Fase U1:** Schemas (0/2 tasks)
  - [ ] Task U1.1: Mover deleteUserSchema a schemas.ts
  - [ ] Task U1.2: Renombrar id → userId
- [ ] **Fase U2:** Server Actions (0/3 tasks)
  - [ ] Task U2.1: Actualizar update-user.ts
  - [ ] Task U2.2: Actualizar delete-user.ts
  - [ ] Task U2.3: (Opcional) Actualizar create-user.ts
- [ ] **Fase U3:** Service Layer (0/3 tasks)
  - [ ] Task U3.1: Actualizar updateUserAsAdmin
  - [ ] Task U3.2: Actualizar deleteUserAsAdmin
  - [ ] Task U3.3: (Opcional) Actualizar createUserAsAdmin
- [ ] **Fase U4:** Componentes (0/2 tasks)
  - [ ] Task U4.1: Actualizar edit-user-dialog.tsx
  - [ ] Task U4.2: Actualizar delete-user-dialog.tsx
- [ ] **Fase U5:** Testing (0/3 tasks)
  - [ ] Task U5.1: Verificar Build
  - [ ] Task U5.2: Testing Manual
  - [ ] Task U5.3: Verificar Consistencia Final

**Total:** 0/13 tasks completadas (0%)  
**Tiempo estimado total:** ~2-3 horas

---

## 🎉 Criterio de Éxito

El refactor se considera completo cuando:

1. ✅ Todos los checkboxes están marcados
2. ✅ `pnpm build` pasa sin errores
3. ✅ Todos los tests manuales pasan
4. ✅ La estructura de `package-definitions/` es idéntica a `packages/`
5. ✅ No hay diferencias en patrones entre ambos módulos
