# 📋 Plan de Refactorización: Package Definitions (Fix Schemas)

Este plan tiene como objetivo solucionar la deuda técnica identificada en `src/modules/package-definitions`, alineando la estructura de Schemas, Utils y Server Actions con la arquitectura estándar del proyecto (ver `src/modules/clients` y `docs/1-funko-architecture/estructura/schemas-guide.md`).

> **Problema Principal**: `updatePackageDefSchema` mezcla erróneamente validaciones de UI (Form) con datos de Servidor (Action) y campos inmutables (`sessions`, `id`), causando errores de tipado y lógica.

---

## 🏗️ 1. Schemas (src/modules/package-definitions/schemas.ts)

Separar estrictamente los schemas de UI y Server Actions. Eliminar campos inmutables de los schemas de actualización.

- [ ] **Crear `updatePackageDefFormSchema` (UI)**:
  - Campos permitidos: `name`, `price`, `status`, `description`.
  - **Eliminar**: `sessions` (es inmutable), `packageDefId` (es contexto, no input de form).
- [ ] **Crear `updatePackageDefActionSchema` (Server)**:
  - Extender de `updatePackageDefFormSchema`.
  - Agregar: `packageDefId` (uuid/cuid).
- [ ] **Refactorizar `createPackageDef...`**:
  - Dividir en `FormSchema` y `ActionSchema` (aunque sean idénticos, por consistencia).
  - Asegurar uso correcto de `z.coerce` para números.
- [ ] **Corregir Tipos Exportados**:
  - `*Input`: Usar `z.input<T>` (para aceptar strings raw del form).
  - `*Values`: Usar `z.infer<T>` (para datos procesados/validos).
  - Asegurar que `sessions` NO esté presente en `UpdatePackageDefInput`.

## 🛠️ 2. Utils (src/modules/package-definitions/utils.ts)

Alinear los valores por defecto con los nuevos schemas de formulario.

- [ ] **Actualizar `getUpdatePackageDefDefaults`**:
  - Retorno: `UpdatePackageDefFormValues` (nuevo tipo).
  - **Eliminar**: `id` y `sessions` del objeto retornado (ya no deben estar en el form type).
- [ ] **Revisar `getCreatePackageDefaults`**:
  - Asegurar que retorne strings vacíos o valores compatibles con `CreatePackageDefFormValues` (Input type).

## 💻 3. Componentes (Dialogs)

Actualizar los dialogs para usar los nuevos schemas y manejar campos inmutables como "Solo Lectura" visual, fuera del `react-hook-form` state.

- [ ] **Refactorizar `EditPackageDefDialog`**:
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

- [ ] **Revisar `CreatePackageDefDialog`**:
  - Asegurar que usa `createPackageDefFormSchema`.
  - Validar coerción de `price` y `sessions` (strings -> numbers).

## ⚡ 4. Server Actions (actions/update-package-def.ts)

Asegurar que el Server Action reciba y valide correctamente los datos.

- [ ] **Actualizar Firma**:
  - Input: `UpdatePackageDefActionInput` (no el del schema viejo).
  - Validación: `updatePackageDefActionSchema.safeParse`.
- [ ] **Lógica Prisma**:
  - Asegurar que solo se actualicen los campos permitidos.
  - El `where` usa `packageDefId`.
  - `sessions` NO debe actualizarse (prisma `update` no debe incluirlo).

## 🧪 5. Verificación

- [ ] Compilar el proyecto (`tsc --noEmit`) para asegurar que no hay errores de tipos.
- [ ] Probar flujo completo: Crear -> Editar (cambiando precio/nombre) -> Guardar.
- [ ] Verificar que "Sesiones" no se altera al editar otros campos.

---

## 🔍 Auditoría Global de Schemas (Compliance Checklist)

Verificar la adherencia estricta a `docs/1-funko-architecture/estructura/schemas-guide.md` en el resto de módulos.

### 📦 Module: Packages (`src/modules/packages`)
- [ ] **Schemas**: ¿Tiene `FormSchema` y `ActionSchema` separados?
- [ ] **Action ID**: ¿`updatePackageActionSchema` incluye `packageId` y el FormSchema NO?
- [ ] **Tipos**: ¿Usa `z.input` para acciones de entrada y `z.infer` para uso interno?
- [ ] **Inmutabilidad**: ¿Campos calculados o de solo lectura fuera del FormSchema?

### 👥 Module: Users (`src/modules/users`)
- [ ] **Schemas**: ¿Separación UI/Server correcta?
- [ ] **Action ID**: ¿`userId` está solo en el `ActionSchema` y no en el Form?
- [ ] **Tipos**: ¿Correcto uso de `z.input` vs `z.infer`?
- [ ] **Utils**: ¿Defaults retornan solo tipos `FormValues`?

### 👤 Module: Clients (`src/modules/clients`) - **REFERENCE MODEL**
- [ ] **Validación Doble**: Confirmar que sigue siendo la referencia correcta y no ha habido regresiones.
- [ ] Ver `createClientFormSchema` vs `createClientActionSchema`.

### 💳 Module: Payments (`src/modules/payments`)
- [ ] **Schemas**: ¿Definidos en `schemas.ts` y no inline?
- [ ] **Valores Monetarios**: ¿Uso de `z.coerce.number()` y validación correcta?
- [ ] **Action ID**: ¿ IDs de pago/cliente manejados en `ActionSchema`?

### 📅 Module: Sessions (`src/modules/sessions`)
- [ ] **Schemas**: ¿Estructura estándar respetada?
- [ ] **Fechas**: ¿Manejo de fechas con strings en input y Date en values?
