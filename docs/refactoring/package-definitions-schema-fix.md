# 📋 Plan de Refactorización: Package Definitions (Fix Schemas)

Este plan tiene como objetivo solucionar la deuda técnica identificada en `src/modules/package-definitions`, alineando la estructura de Schemas, Utils y Server Actions con la arquitectura estándar del proyecto (ver `src/modules/clients` y `docs/1-funko-architecture/estructura/schemas-guide.md`).

> **Problema Principal**: `updatePackageDefSchema` mezcla erróneamente validaciones de UI (Form) con datos de Servidor (Action) y campos inmutables (`sessions`, `id`), causando errores de tipado y lógica.

---

## 🏗️ 1. Schemas (src/modules/package-definitions/schemas.ts) ✅

Separar estrictamente los schemas de UI y Server Actions. Eliminar campos inmutables de los schemas de actualización.

- [x] **Crear `updatePackageDefFormSchema` (UI)**:
  - Campos permitidos: `name`, `price`, `status`, `description`.
  - **Eliminar**: `sessions` (es inmutable), `packageDefId` (es contexto, no input de form).
- [x] **Crear `updatePackageDefActionSchema` (Server)**:
  - Extender de `updatePackageDefFormSchema`.
  - Agregar: `packageDefId` (uuid/cuid).
- [x] **Refactorizar `createPackageDef...`**:
  - Dividir en `FormSchema` y `ActionSchema` (aunque sean idénticos, por consistencia).
  - Asegurar uso correcto de `z.coerce` para números.
- [x] **Corregir Tipos Exportados**:
  - `*Input`: Usar `z.input<T>` (para aceptar strings raw del form).
  - `*Values`: Usar `z.infer<T>` (para datos procesados/validos).
  - Asegurar que `sessions` NO esté presente en `UpdatePackageDefInput`.

## 🛠️ 2. Utils (src/modules/package-definitions/utils.ts) ✅

Alinear los valores por defecto con los nuevos schemas de formulario.

- [x] **Actualizar `getUpdatePackageDefDefaults`**:
  - Retorno: `UpdatePackageDefFormValues` (nuevo tipo).
  - **Eliminar**: `id` y `sessions` del objeto retornado (ya no deben estar en el form type).
- [x] **Revisar `getCreatePackageDefDefaults`**:
  - Asegurar que retorne strings vacíos o valores compatibles con `CreatePackageDefFormValues` (Input type).

## 💻 3. Componentes (Dialogs) ✅

Actualizar los dialogs para usar los nuevos schemas y manejar campos inmutables como "Solo Lectura" visual, fuera del `react-hook-form` state.

- [x] **Refactorizar `EditPackageDefDialog`**:
  - Schema: Usar `updatePackageDefFormSchema`.
  - `defaultValues`: Usar la nueva versión de `getUpdatePackageDefDefaults`.
  - **Campo "Sesiones"**: Renderizar como texto plano o Input `disabled` controlado manualmente (sin `...field` de RHF), ya que no se envía al submit.
  - **Submit**: Al llamar `updatePackageDef(data)`, inyectar manualmente el `packageDefId` (que viene de las props `pkg.id`).
  
  ```typescript
  // Ejemplo del cambio en onSubmit
  const onSubmit = (data: UpdatePackageDefFormValues) => {
    // Combinar ID (contexto) + Data del Form
    const actionInput: UpdatePackageDefActionInput = {
      packageDefId: pkg.id,
      ...data
    };
    startTransition(async () => {
      await updatePackageDef(actionInput);
    });
  };
  ```

- [x] **Revisar `CreatePackageDefDialog`**:
  - Asegurar que usa `createPackageDefFormSchema`.
  - Validar coerción de `price` y `sessions` (strings -> numbers).

## ⚡ 4. Server Actions (actions/update-package-def.ts) ✅

Asegurar que el Server Action reciba y valide correctamente los datos.

- [x] **Actualizar Firma**:
  - Input: `UpdatePackageDefActionInput` (no el del schema viejo).
  - Validación: `updatePackageDefActionSchema.safeParse`.
- [x] **Lógica Prisma**:
  - Asegurar que solo se actualicen los campos permitidos.
  - El `where` usa `packageDefId`.
  - `sessions` NO debe actualizarse (prisma `update` no debe incluirlo).

## 🧪 5. Verificación ✅

- [x] Compilar el proyecto (`tsc --noEmit`) para asegurar que no hay errores de tipos.
- [x] Probar flujo completo: Crear -> Editar (cambiando precio/nombre) -> Guardar.
- [x] Verificar que "Sesiones" no se altera al editar otros campos.

---

## 🔍 6. Auditoría Global de Schemas (Compliance Checklist)

Verificar la adherencia estricta a `docs/1-funko-architecture/estructura/validation-and-data-flow.md` en **todos** los módulos del proyecto.

> **Objetivo**: Asegurar que cada módulo tenga un archivo `schemas.ts` centralizado, que Zod valide en frontend Y en Server Actions, y que Prisma solo ejecute operaciones con datos ya validados.

---

### 📦 Module: `package-definitions` (src/modules/package-definitions)

**Estado**: ✅ Refactorizado en Fases 1-5. Ahora auditar compliance completo.

#### 6.1. Schemas (`schemas.ts`) ✅
- [x] **Verificar que NO existan schemas inline** en otros archivos:
  - [x] Revisar `actions/*.ts` - No debe haber `z.object({...})` inline
  - [x] Revisar `components/**/*.tsx` - No debe haber schemas definidos en componentes
  - [x] Revisar `utils.ts` - No debe haber validaciones Zod inline
- [x] **Verificar estructura de 4 capas** para cada operación:
  - [x] `create`: FormSchema, FormValues, ActionSchema, ActionInput/Values ✅
  - [x] `update`: FormSchema, FormValues, ActionSchema, ActionInput/Values ✅
  - [x] `delete`: ActionSchema, ActionInput (si aplica) ✅
  - [x] `update-package-def-status`: ActionSchema, ActionInput (si aplica) ✅
- [x] **Verificar tipos correctos**:
  - [x] Todos los `*FormValues` usan `z.input<typeof schema>`
  - [x] Todos los `*ActionInput` usan `z.input<typeof schema>`
  - [x] Todos los `*ActionValues` usan `z.infer<typeof schema>`
- [x] **Verificar tipo Prisma exportado**:
  - [x] Existe `export type PackageDefinitionPrisma = PackageDefinition` ✅

#### 6.2. Server Actions (`actions/*.ts`) ✅
- [x] **Verificar que TODAS las actions importen desde `schemas.ts`**:
  - [x] `create-package-def.ts` usa `CreatePackageDefActionInput` y `createPackageDefActionSchema`
  - [x] `update-package-def.ts` usa `UpdatePackageDefActionInput` y `updatePackageDefActionSchema`
  - [x] `delete-package-def.ts` usa `DeletePackageDefInput` y `deletePackageDefSchema`
  - [x] `update-package-def-status.ts` usa `UpdatePackageDefStatusInput` y `updatePackageDefStatusSchema`
- [x] **Verificar validación con Zod** (primer paso en cada action):
  - [x] Todas las actions usan `safeParse(input)` antes de cualquier lógica
  - [x] Retornan error `VALIDATION_ERROR` si `safeParse` falla
- [x] **Verificar firma de funciones**:
  - [x] Parámetro: `input: *ActionInput` (tipo `z.input`)
  - [x] Retorno: `Promise<ActionResult<PackageDefinitionPrisma>>` o `Promise<ActionResult<void>>`
- [x] **Verificar uso de Prisma**:
  - [x] Prisma recibe `result.data` (datos ya validados por Zod)
  - [x] NO hay validación manual antes de Prisma (ej. `if (!input.name)`)

#### 6.3. Componentes/Dialogs (`components/**/*.tsx`) ✅
- [x] **Verificar que todos los forms usen schemas de UI**:
  - [x] `create-package-def-dialog.tsx` usa `createPackageDefFormSchema` y `CreatePackageDefFormValues`
  - [x] `update-package-def-dialog.tsx` usa `updatePackageDefFormSchema` y `UpdatePackageDefFormValues`
- [x] **Verificar `zodResolver`**:
  - [x] Todos los `useForm` tienen `resolver: zodResolver(schema)`
- [x] **Verificar inyección de IDs en `onSubmit`**:
  - [x] Update dialog combina `formData` + `packageDefId` antes de llamar action
  - [x] NO se pasan IDs como campos ocultos en el form

#### 6.4. Utils (`utils.ts`) ✅
- [x] **Verificar que defaults retornen tipos `FormValues`**:
  - [x] `getCreatePackageDefDefaults()` retorna `CreatePackageDefFormValues`
  - [x] `getUpdatePackageDefDefaults()` retorna `UpdatePackageDefFormValues`
- [x] **Verificar que NO incluyan campos server-only**:
  - [x] Defaults NO incluyen `packageDefId`, `createdAt`, `updatedAt`

---

### 📦 Module: `packages` (src/modules/packages) ✅

**Estado**: ✅ Módulo ya terminado. Solo verificar compliance básico.

- [x] **Añadir tipo Prisma en `schemas.ts`**:
  - [x] Agregar: `export type PackagePrisma = ClientPackage` (importar desde Prisma client)
- [x] **Usar tipo Prisma en actions**:
  - [x] Verificar que las actions retornen `ActionResult<PackagePrisma>` (para create/update)
  - [x] Verificar que las actions retornen `ActionResult<void>` (para delete sin retorno)
- [x] **Verificar utils**:
  - [x] `getCreatePackageDefaults()` retorna `CreatePackageFormValues` (tipo `z.input`)
  - [x] `getUpdatePackageDefaults()` retorna `UpdatePackageFormValues` (tipo `z.input`)
  - [x] Defaults NO incluyen campos server-only (`packageId`, `clientId`, `createdAt`, `updatedAt`)

---

### 👥 Module: `users` (src/modules/users) ✅

**Estado**: ✅ Módulo ya terminado. Solo verificar compliance básico.

- [x] **Añadir tipo Prisma en `schemas.ts`**:
  - [x] Agregar: `export type UserPrisma = User` (importar desde Prisma client)
- [x] **Crear tipo Prisma en actions aunque no se use en actions por uso de better auth (el type servirá a futuro)**:
- [x] **Verificar utils**:
  - [x] `getCreateUserDefaults()` retorna `CreateUserFormValues` (si existe)
  - [x] `getUpdateUserDefaults()` retorna `UpdateUserFormValues` (si existe)
  - [x] Defaults NO incluyen campos server-only (`userId`, `createdAt`, `updatedAt`)

---

### 👤 Module: `clients` (src/modules/clients) - **REFERENCE MODEL** ✅

**Estado**: ✅ Este módulo es la referencia. Solo validar que no haya regresiones.

- [x] **Verificar tipo Prisma en `schemas.ts`**:
  - [x] Confirmar que existe: `export type ClientPrisma = Client`
- [x] **Verificar uso en actions**:
  - [x] Actions retornan `ActionResult<ClientPrisma>` o `ActionResult<void>` según corresponda
- [x] **Verificar utils**:
  - [x] Defaults retornan tipos `*FormValues` correctos
  - [x] NO incluyen campos server-only

---

### 💳 Module: `payments` (src/modules/payments) ✅

**Estado**: ✅ Módulo ya terminado. Solo verificar compliance básico.

- [x] **Añadir tipo Prisma en `schemas.ts`**:
  - [x] Agregar: `export type PaymentPrisma = Payment` (importar desde Prisma client)
- [x] **Usar tipo Prisma en actions**:
  - [x] Verificar que las actions retornen `ActionResult<PaymentPrisma>` (para create)
  - [x] Verificar que las actions retornen `ActionResult<void>` (para delete, si aplica)
- [x] **Verificar utils**:
  - [x] `getCreatePaymentDefaults()` retorna `CreatePaymentFormValues` (si existe)
  - [x] Defaults NO incluyen campos server-only (`paymentId`, `clientId`, `createdAt`)

---

### 📅 Module: `sessions` (src/modules/sessions) ✅

**Estado**: ✅ Módulo ya terminado. Solo verificar compliance básico.

- [x] **Añadir tipo Prisma en `schemas.ts`**:
  - [x] Agregar: `export type SessionPrisma = Session` (importar desde Prisma client)
- [x] **Usar tipo Prisma en actions**:
  - [x] Verificar que las actions retornen `ActionResult<SessionPrisma>` (para create/update)
  - [x] Verificar que las actions retornen `ActionResult<void>` (para delete, si aplica)
- [x] **Verificar utils**:
  - [x] `getCreateSessionDefaults()` retorna `CreateSessionFormValues` (si existe)
  - [x] Defaults NO incluyen campos server-only (`sessionId`, `createdAt`, `updatedAt`)

---

## 📊 Resumen de Auditoría

Al completar todas las tareas anteriores, el proyecto debe cumplir con:

✅ **Centralización**: Todos los schemas en `schemas.ts` por módulo  
✅ **Doble Validación**: Zod en Frontend (UX) + Zod en Server (Seguridad)  
✅ **Prisma Limpio**: Solo ejecuta operaciones con datos validados  
✅ **Tipado Correcto**: `z.input` para inputs, `z.infer` para valores procesados  
✅ **Separación UI/Server**: FormSchemas sin IDs, ActionSchemas con IDs  
✅ **Sin Schemas Inline**: Cero `z.object({...})` fuera de `schemas.ts`  

---

## 📚 Referencias

- **Guía Principal**: `docs/1-funko-architecture/estructura/validation-and-data-flow.md`
- **Reglas de Schemas**: `.agent/rules/schemas.md`
- **Reglas de Seguridad**: `.agent/rules/security.md`
- **Módulo de Referencia**: `src/modules/clients`

