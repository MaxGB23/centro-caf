# Package Definitions Module - Consistency Audit

**Fecha:** 2026-02-11  
**Objetivo:** Alinear el módulo `package-definitions` con los patrones establecidos en el módulo `packages`

---

## 📋 Resumen Ejecutivo

El módulo `package-definitions` presenta múltiples inconsistencias con los patrones arquitectónicos establecidos en el módulo `packages`. Este documento identifica las discrepancias y propone un plan de acción para lograr consistencia total.

---

## 🔍 Inconsistencias Identificadas

### 1. **Falta de Archivo `utils.ts`**

**Ubicación:** `src/modules/package-definitions/`

**Problema:**
- ❌ No existe archivo `utils.ts` en el módulo
- ✅ El módulo `packages` tiene `utils.ts` con funciones helper para defaults

**Impacto:**
- Los defaults están hardcodeados directamente en los componentes
- No hay reutilización de lógica de transformación de datos
- Dificulta testing y mantenimiento

**Archivos afectados:**
- `components/dialogs/create-package-def-dialog.tsx` (L43-49)
- `components/dialogs/edit-package-def-dialog.tsx` (L53-59, L65-71)

---

### 2. **Desestructuración Inconsistente en Dialogs**

**Ubicación:** `components/dialogs/create-package-def-dialog.tsx`

**Problema:**
```typescript
// ❌ Package Definitions - NO desestructura
const onSubmit = (data: any) => {
  startTransition(async () => {
    const result = await createPackageDef(data);  // ← Pasa todo el objeto
  });
};
```

```typescript
// ✅ Packages - SÍ desestructura
function onSubmit(data: CreatePackageFormValues) {
  startTransition(async () => {
    const { packageType, totalPrice, startDate } = data;  // ← Desestructura
    
    const result = await createPackage({
      clientId,
      packageType,
      totalPrice,
      startDate,
    });
  });
}
```

**Impacto:**
- Menos legibilidad
- No sigue el patrón de naming `entity[id]`
- Inconsistencia con el resto de la aplicación

**Archivos afectados:**
- `components/dialogs/create-package-def-dialog.tsx` (L52-64)
- `components/dialogs/edit-package-def-dialog.tsx` (L75-86)

---

### 3. **Actions No Retornan Entity (Parcialmente Resuelto)**

**Ubicación:** `actions/`

**Problema:**
```typescript
// ❌ update-package-def.ts - Retorna void
export async function updatePackageDef(
  data: UpdatePackageDefInput,
): Promise<ActionResult<void>> {
  // ...
  await prisma.packageDefinition.update({ ... });
  return { success: true, data: undefined };  // ← No retorna la entidad
}
```

```typescript
// ✅ update-package.ts - Retorna entity
export async function updatePackage(
  data: UpdatePackageActionInput
): Promise<ActionResult<ClientPackage>> {
  // ...
  const pkg = await prisma.clientPackage.update({ ... });
  return { success: true, data: pkg };  // ← Retorna la entidad
}
```

**Estado:**
- ✅ `create-package-def.ts` - **CORREGIDO** (ahora retorna `PackageDefinition`)
- ❌ `update-package-def.ts` - **PENDIENTE** (retorna `void`)
- ❌ `delete-package-definition.ts` - **PENDIENTE** (retorna `void`)
- ❌ `toggle-package-status.ts` - **PENDIENTE** (retorna `void`)

**Impacto:**
- No se puede usar `entity.id` después de la operación
- Inconsistencia con el patrón establecido
- Dificulta operaciones que requieren el ID generado

---

### 4. **Naming de IDs No Sigue Convención**

**Ubicación:** `schemas.ts`, `actions/`

**Problema:**
```typescript
// ❌ Package Definitions - Usa "id" genérico en schemas
export const updatePackageDefSchema = z.object({
  id: z.string(),  // ← Genérico
  name: z.string().min(1),
  // ...
});

export const deletePackageDefSchema = z.object({
  id: z.string(),  // ← Genérico
});
```

```typescript
// ✅ Packages - Usa "{entity}Id" específico
export const updatePackageActionSchema = z.object({
  packageId: z.string().uuid(),  // ← Específico
  packageType: packageTypeEnum,
  // ...
});

export const deletePackageActionSchema = z.object({
  packageId: z.string().uuid(),  // ← Específico
});
```

**Referencia:** `docs/architecture/naming-id.md` (L21-23)

**Impacto:**
- Viola la convención de naming establecida
- Menos claridad en schemas
- Inconsistencia con otros módulos

**Archivos afectados:**
- `schemas.ts` (L14-15, L25-26, L31-32)
- `actions/update-package-def.ts` (L29)
- `actions/delete-package-definition.ts`
- `actions/toggle-package-status.ts`

---

### 5. **Falta de Mappers/Transformers**

**Ubicación:** `components/dialogs/`

**Problema:**
- ❌ No existen funciones mapper para transformar datos de DB a formulario
- ✅ El módulo `packages` tiene `getUpdatePackageDefaults()` en `utils.ts`

**Ejemplo necesario:**
```typescript
// Necesario en utils.ts
export function getUpdatePackageDefDefaults(pkg: PackageDefinition): UpdatePackageDefInput {
  return {
    packageDefId: pkg.id,
    name: pkg.name,
    price: pkg.price,
    status: pkg.status as "Activo" | "Inactivo",
    description: pkg.description || "",
  };
}
```

**Impacto:**
- Lógica de transformación duplicada en componentes
- Dificulta testing
- Menos reutilización de código

---

### 6. **Tipos `any` en Handlers**

**Ubicación:** `components/dialogs/`

**Problema:**
```typescript
// ❌ Package Definitions - Usa "any"
const onSubmit = (data: any) => {
  // ...
};
```

```typescript
// ✅ Packages - Usa tipos específicos
function onSubmit(data: CreatePackageFormValues) {
  // ...
}
```

**Impacto:**
- Pérdida de type safety
- Más propenso a errores en runtime
- Inconsistencia con TypeScript best practices

**Archivos afectados:**
- `components/dialogs/create-package-def-dialog.tsx` (L52)
- `components/dialogs/edit-package-def-dialog.tsx` (L75)

---

### 7. **Estructura de Props Inconsistente**

**Ubicación:** `components/dialogs/edit-package-def-dialog.tsx`

**Problema:**
```typescript
// ❌ Package Definitions - Pasa objeto completo con nombre genérico
interface EditPackageDefDialogProps {
  pkg: PackageDef;  // ← Nombre abreviado, no sigue convención
}
```

```typescript
// ✅ Packages - Usa nombre descriptivo y estructura clara
interface EditPackageDialogProps {
  package: {  // ← Nombre completo y descriptivo
    id: string;
    type: PackageType;
    cost: number;
    status: PackageStatus;
    startDate: Date;
  };
}

export function EditPackageDialog({
  package: pkg, // ✅ Packages - Alias por palabra reservada
  ...props
}: EditPackageDialogProps) {
  // ...
}
```

**Referencia:** `docs/architecture/naming-id.md` (L40-64)

**Impacto:**
- Inconsistencia en naming
- Menos claridad en interfaces
- No sigue la convención de usar `id` dentro de objetos

---

## 📊 Resumen de Archivos Afectados

| Archivo | Inconsistencias | Prioridad |
|---------|----------------|-----------|
| `actions/create-package-def.ts` | ✅ **CORREGIDO** | - |
| `actions/update-package-def.ts` | #3, #4 | 🔴 Alta |
| `actions/delete-package-definition.ts` | #3, #4 | 🔴 Alta |
| `actions/toggle-package-status.ts` | #3, #4 | 🔴 Alta |
| `schemas.ts` | #4 | 🔴 Alta |
| `components/dialogs/create-package-def-dialog.tsx` | #2, #6 | 🟡 Media |
| `components/dialogs/edit-package-def-dialog.tsx` | #2, #5, #6, #7 | 🟡 Media |
| `utils.ts` | #1 (no existe) | 🔴 Alta |

---

## 🎯 Reglas de Consistencia a Aplicar

### Regla 1: Desestructuración en Dialogs
**Patrón:**
```typescript
function onSubmit(data: FormValues) {
  startTransition(async () => {
    const { field1, field2, field3 } = data;
    
    const result = await action({
      entityId: entity.id,  // Si aplica
      field1,
      field2,
      field3,
    });
  });
}
```

**Aplica a:**
- Todos los dialog handlers (`onSubmit`)
- Todos los componentes que llaman Server Actions

---

### Regla 2: Naming de IDs en Schemas
**Patrón:**
```typescript
// Schemas siempre usan {entity}Id
export const actionSchema = z.object({
  packageDefId: z.string(),  // ← Específico, no "id"
  // otros campos...
});
```

**Referencia:** `docs/architecture/naming-id.md` (L21-23)

**Aplica a:**
- Todos los schemas Zod
- Todas las Server Actions (desestructuración)

---

### Regla 3: Actions Retornan Entity
**Patrón:**
```typescript
export async function action(
  data: Input
): Promise<ActionResult<Entity>> {  // ← Retorna la entidad, no void
  // ...
  const entity = await prisma.model.operation({ ... });
  return { success: true, data: entity };  // ← Retorna entity
}
```

**Aplica a:**
- `create-*` actions
- `update-*` actions
- `delete-*` actions (si se necesita el ID para UI)

---

### Regla 4: Archivo utils.ts Obligatorio
**Contenido mínimo:**
```typescript
// Funciones para defaults de formularios
export function getCreateEntityDefaults(): FormValues { ... }
export function getUpdateEntityDefaults(entity: Entity): FormValues { ... }

// Funciones para transformación de datos
export function mapEntityToForm(entity: Entity): FormValues { ... }
export function mapFormToEntity(form: FormValues): EntityInput { ... }
```

**Aplica a:**
- Todos los módulos con formularios
- Todos los módulos con Server Actions

---

### Regla 5: Type Safety en Handlers
**Patrón:**
```typescript
// ❌ Evitar
const onSubmit = (data: any) => { ... }

// ✅ Usar
function onSubmit(data: SpecificFormValues) { ... }
```

**Aplica a:**
- Todos los form handlers
- Todos los event handlers

---

### Regla 6: Props con Objetos Usan `id`
**Patrón:**
```typescript
interface DialogProps {
  entity: {
    id: string;        // ← "id" dentro del objeto
    field1: Type1;
    field2: Type2;
  };
}

// Al llamar action:
const result = await updateEntity({
  entityId: entity.id,  // ← Convierte a "entityId" para schema
  field1: data.field1,
});
```

**Referencia:** `docs/architecture/naming-id.md` (L17-19)

**Aplica a:**
- Todas las props de componentes que reciben objetos
- Todas las interfaces de diálogos de edición

---

## 📝 Plan de Acción (To-Do)

### Fase 1: Infraestructura Base (Alta Prioridad)

#### Task 1.1: Crear `utils.ts`
- [ ] Crear archivo `src/modules/package-definitions/utils.ts`
- [ ] Implementar `getCreatePackageDefDefaults()`
- [ ] Implementar `getUpdatePackageDefDefaults(pkg: PackageDefinition)`
- [ ] Agregar tests unitarios para utils

**Archivos a crear:**
- `src/modules/package-definitions/utils.ts`

**Archivos a modificar:**
- Ninguno (nuevo archivo)

---

#### Task 1.2: Actualizar Schemas con Naming Correcto
- [ ] Renombrar `id` → `packageDefId` en `updatePackageDefSchema`
- [ ] Renombrar `id` → `packageDefId` en `deletePackageDefSchema`
- [ ] Renombrar `id` → `packageDefId` en `togglePackageDefSchema`
- [ ] Actualizar tipos TypeScript generados por Zod

**Archivos a modificar:**
- `src/modules/package-definitions/schemas.ts`

**Breaking changes:**
- Todos los archivos que usan estos schemas deben actualizarse

---

### Fase 2: Server Actions (Alta Prioridad)

#### Task 2.1: Actualizar `update-package-def.ts`
- [ ] Cambiar return type de `ActionResult<void>` → `ActionResult<PackageDefinition>`
- [ ] Capturar resultado de `prisma.packageDefinition.update()` en variable `pkg`
- [ ] Retornar `{ success: true, data: pkg }`
- [ ] Actualizar desestructuración: `id` → `packageDefId`

**Archivos a modificar:**
- `src/modules/package-definitions/actions/update-package-def.ts`

**Patrón a seguir:**
```typescript
export async function updatePackageDef(
  data: UpdatePackageDefInput,
): Promise<ActionResult<PackageDefinition>> {
  // ...
  const { packageDefId, name, price, status, description } = result.data;
  
  const pkg = await prisma.packageDefinition.update({
    where: { id: packageDefId },
    data: { name, price, status, description: description || null },
  });
  
  revalidateTag("package-definitions", { expire: 0 } as any);
  return { success: true, data: pkg };
}
```

---

#### Task 2.2: Actualizar `delete-package-definition.ts`
- [ ] Cambiar return type de `ActionResult<void>` → `ActionResult<PackageDefinition>`
- [ ] Capturar resultado de `prisma.packageDefinition.delete()` en variable `pkg`
- [ ] Retornar `{ success: true, data: pkg }`
- [ ] Actualizar desestructuración: `id` → `packageDefId`

**Archivos a modificar:**
- `src/modules/package-definitions/actions/delete-package-definition.ts`

---

#### Task 2.3: Actualizar `toggle-package-status.ts`
- [ ] Cambiar return type de `ActionResult<void>` → `ActionResult<PackageDefinition>`
- [ ] Capturar resultado de `prisma.packageDefinition.update()` en variable `pkg`
- [ ] Retornar `{ success: true, data: pkg }`
- [ ] Actualizar desestructuración: `id` → `packageDefId`

**Archivos a modificar:**
- `src/modules/package-definitions/actions/toggle-package-status.ts`

---

### Fase 3: Componentes (Media Prioridad)

#### Task 3.1: Actualizar `create-package-def-dialog.tsx`
- [ ] Importar `getCreatePackageDefDefaults` desde `utils.ts`
- [ ] Usar función helper para `defaultValues`
- [ ] Cambiar tipo de `onSubmit`: `(data: any)` → `(data: CreatePackageDefInput)`
- [ ] Desestructurar datos antes de llamar action
- [ ] Usar `form.reset(getCreatePackageDefDefaults())` al cerrar

**Archivos a modificar:**
- `src/modules/package-definitions/components/dialogs/create-package-def-dialog.tsx`

**Patrón a seguir:**
```typescript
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

---

#### Task 3.2: Actualizar `edit-package-def-dialog.tsx`
- [ ] Importar `getUpdatePackageDefDefaults` desde `utils.ts`
- [ ] Cambiar prop `pkg: PackageDef` → `packageDef: { id, name, ... }`
- [ ] Usar función helper para `defaultValues`
- [ ] Cambiar tipo de `onSubmit`: `(data: any)` → `(data: UpdatePackageDefInput)`
- [ ] Desestructurar datos antes de llamar action
- [ ] Actualizar llamada a action con `packageDefId: packageDef.id`

**Archivos a modificar:**
- `src/modules/package-definitions/components/dialogs/edit-package-def-dialog.tsx`

**Patrón a seguir:**
```typescript
interface EditPackageDefDialogProps {
  packageDef: {
    id: string;
    name: string;
    price: number;
    status: string;
    description: string | null;
    sessions: number;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const form = useForm<UpdatePackageDefInput>({
  resolver: zodResolver(updatePackageDefSchema),
  defaultValues: getUpdatePackageDefDefaults(packageDef),
});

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
```

---

### Fase 4: Actualizar Consumers (Media Prioridad)

#### Task 4.1: Actualizar todos los componentes que usan los dialogs
- [ ] Buscar todos los usos de `EditPackageDefDialog`
- [ ] Actualizar props: `pkg={...}` → `packageDef={{ id, name, ... }}`
- [ ] Verificar que se pasa el objeto con estructura correcta

**Archivos a buscar:**
```bash
grep -r "EditPackageDefDialog" src/modules/package-definitions/
grep -r "CreatePackageDefDialog" src/modules/package-definitions/
```

---

### Fase 5: Testing y Validación (Baja Prioridad)

#### Task 5.1: Verificar Build
- [ ] Ejecutar `pnpm build`
- [ ] Verificar que no hay errores de TypeScript
- [ ] Verificar que no hay errores de linting

#### Task 5.2: Testing Manual
- [ ] Crear nuevo Package Definition
- [ ] Editar Package Definition existente
- [ ] Eliminar Package Definition
- [ ] Toggle status de Package Definition
- [ ] Verificar que todas las operaciones funcionan correctamente

#### Task 5.3: Verificar Consistencia
- [ ] Comparar estructura de `package-definitions/` con `packages/`
- [ ] Verificar que todos los patrones son consistentes
- [ ] Actualizar documentación si es necesario

---

## 🔄 Orden de Ejecución Recomendado

1. **Fase 1** (Infraestructura) - Crear base sólida
2. **Fase 2** (Server Actions) - Actualizar contratos de datos
3. **Fase 3** (Componentes) - Actualizar UI para usar nuevos contratos
4. **Fase 4** (Consumers) - Actualizar todos los usos
5. **Fase 5** (Testing) - Validar que todo funciona

**Razón del orden:**
- Crear utils primero permite usarlos en componentes
- Actualizar schemas y actions antes de componentes evita errores de tipo
- Actualizar consumers al final asegura que todos los contratos estén listos
- Testing al final valida todo el trabajo

---

## ⚠️ Breaking Changes Esperados

### 1. Schemas
- `id` → `packageDefId` en todos los schemas
- Todos los archivos que usan estos schemas deben actualizarse

### 2. Props de Componentes
- `pkg: PackageDef` → `packageDef: { id, name, ... }`
- Todos los componentes que usan `EditPackageDefDialog` deben actualizarse

### 3. Return Types de Actions
- `ActionResult<void>` → `ActionResult<PackageDefinition>`
- Componentes que usan estas actions pueden necesitar ajustes

---

## 📚 Referencias

- **Naming Conventions:** `docs/architecture/naming-id.md`
- **Módulo de Referencia:** `src/modules/packages/`
- **Patrón ActionResult:** `src/types/index.ts`
- **Error Handling:** `src/core/errors/`

---

## ✅ Checklist Final

Antes de considerar completa la refactorización:

- [ ] Todos los archivos en `package-definitions/` siguen los mismos patrones que `packages/`
- [ ] Existe archivo `utils.ts` con funciones helper
- [ ] Todos los schemas usan `{entity}Id` en lugar de `id`
- [ ] Todas las actions retornan la entidad, no `void`
- [ ] Todos los handlers tienen tipos específicos, no `any`
- [ ] Todas las props con objetos usan `id` dentro del objeto
- [ ] Todos los dialogs desestructuran datos antes de llamar actions
- [ ] `pnpm build` pasa sin errores
- [ ] Testing manual confirma que todo funciona
- [ ] Documentación actualizada si es necesario
