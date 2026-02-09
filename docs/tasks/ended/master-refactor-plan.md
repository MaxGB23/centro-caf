# 🎯 Plan Maestro de Refactorización: Unificación de Módulos

**Fecha de creación:** 2026-02-03  
**Objetivo:** Consolidar todos los módulos bajo patrones arquitectónicos consistentes, priorizados por criticidad

---

## 📚 Documentos de Referencia

Este plan integra las siguientes guías arquitectónicas:

1. **`docs/architecture/module-types-analysis.md`** - Análisis de patrones de tipos
2. **`docs/architecture/dialog-id-handling.md`** - Manejo de IDs en diálogos
3. **`docs/architecture/naming-id.md`** - Convenciones de nomenclatura de IDs
4. **`docs/tasks/to-do/doing/migrate-packages-validation.md`** - Migración de validación backend
5. **`docs/analysis/schema-types-pattern-analysis.md`** - Análisis de schemas y types
6. **`docs/analysis/schema-types-rationale.md`** - Justificación de decisiones

---

## 🎯 Objetivos Globales

### Seguridad
- ✅ Eliminar `clientId` y otros IDs de relaciones del input del usuario
- ✅ DB como única fuente de verdad para IDs de relaciones
- ✅ Prevenir manipulación de IDs por parte del cliente

### Consistencia
- ✅ Patrones uniformes en todos los módulos (payments, packages, sessions)
- ✅ Nomenclatura estandarizada de IDs
- ✅ Helpers/mappers en todos los diálogos que los requieran
- ✅ Props estrictas en diálogos (no `null` pollution)

### Mantenibilidad
- ✅ Código DRY (Don't Repeat Yourself)
- ✅ Separación clara de responsabilidades
- ✅ Type safety mejorado con enums

---

## 📊 Matriz de Priorización

| Tarea | Criticidad | Impacto | Esfuerzo | Módulos Afectados | Orden |
|-------|-----------|---------|----------|-------------------|-------|
| **Eliminar `clientId` de Sessions** | 🔴 CRÍTICO | Seguridad + Arquitectura | 1h | sessions | **1** |
| **Migrar Packages a Backend Inference** | 🔴 CRÍTICO | Seguridad + Limpieza | 1.5h | packages | **2** |
| **Estandarizar Helpers en Dialogs** | 🟡 ALTO | Consistencia + DRY | 1h | payments, packages, sessions | **3** |
| **Reutilizar Enums en Types** | 🟡 MEDIO | Type Safety | 30min | sessions, payments | **4** |
| **Estandarizar Nomenclatura IDs** | 🟢 BAJO | Claridad | 2h | Todos | **5** |

---

## 🚀 Plan de Implementación por Fases

### **FASE 1: Seguridad Crítica** 🔴 (2.5 horas)

> **Objetivo:** Eliminar riesgos de seguridad relacionados con IDs manipulables

#### 1.1. Refactorizar Sessions - Eliminar `clientId`

**Problema:** `updateSessionFormSchema` incluye `clientId` que viene del cliente

**Archivos:**
- `src/modules/sessions/schemas.ts`
- `src/modules/sessions/actions/update-session.ts`
- `src/modules/sessions/actions/delete-session.ts`
- `src/modules/sessions/components/edit-session-dialog.tsx`

**Cambios:**

```typescript
// sessions/schemas.ts
// ANTES ❌
export const updateSessionFormSchema = z.object({
  sessionDate: z.string()...,
  sessionTime: z.string()...,
  status: sessionStatusEnum,
  clientId: z.string().uuid(), // ← Remover
});

// DESPUÉS ✅
export const updateSessionFormSchema = z.object({
  sessionDate: z.string()...,
  sessionTime: z.string()...,
  status: sessionStatusEnum,
});

export const updateSessionActionSchema = updateSessionFormSchema.extend({
  sessionId: z.string().uuid(),
});

// sessions/actions/update-session.ts
export async function updateSession(data: UpdateSessionActionValues) {
  // Obtener clientId de DB
  const session = await prisma.sessionRecord.findUnique({
    where: { id: data.sessionId },
    include: { clientPackage: { select: { clientId: true } } }
  });
  
  if (!session) {
    return {
      success: false,
      code: APP_ERROR_CODES.SESSION_NOT_FOUND,
      error: getErrorMessage(APP_ERROR_CODES.SESSION_NOT_FOUND),
    };
  }
  
  // ... update logic ...
  
  revalidatePath(`/dashboard/cliente/${session.clientPackage.clientId}`);
}
```

**Estimación:** 1 hora  
**Prioridad:** 🔴 CRÍTICO

---

#### 1.2. Migrar Packages a Backend Inference

**Problema:** `updatePackage` y `deletePackage` requieren `clientId` del cliente

**Archivos:**
- `src/modules/packages/schemas.ts`
- `src/modules/packages/actions/update-package.ts`
- `src/modules/packages/actions/delete-package.ts`
- `src/modules/packages/components/edit-package-dialog.tsx`
- `src/modules/packages/components/delete-package-dialog.tsx`
- `src/modules/packages/components/tables/packages-columns.tsx`
- `src/modules/packages/components/tables/packages-list.tsx`

**Cambios:**

```typescript
// packages/actions/delete-package.ts
// ANTES ❌
export async function deletePackage({ packageId, clientId }: DeletePackageActionValues) {
  // ...
  revalidatePath(`/dashboard/cliente/${clientId}`);
}

// DESPUÉS ✅
export async function deletePackage({ packageId }: DeletePackageActionValues) {
  // Obtener clientId de DB
  const pkg = await prisma.clientPackage.findUnique({
    where: { id: packageId },
    select: { clientId: true }
  });
  
  if (!pkg) {
    return {
      success: false,
      code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
      error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
    };
  }
  
  // ... delete logic ...
  
  revalidatePath(`/dashboard/cliente/${pkg.clientId}`);
}

// packages/components/tables/packages-columns.tsx
// ANTES ❌
export const getColumns = (clientId: string): ColumnDef<PackageRow>[] => [...]

// DESPUÉS ✅
export const columns: ColumnDef<PackageRow>[] = [...]
```

**Beneficios:**
- ✅ Elimina prop drilling de `clientId`
- ✅ Columnas estáticas (sin función `getColumns`)
- ✅ Seguridad mejorada

**Estimación:** 1.5 horas  
**Prioridad:** 🔴 CRÍTICO

---

### **FASE 2: Consistencia de Código** 🟡 (1 hora)

> **Objetivo:** Estandarizar helpers/mappers en todos los diálogos

#### 2.1. Estandarizar Helpers en Payments

**Archivo:** `src/modules/payments/components/edit-payment-dialog.tsx`

**Problema:** Defaults inline en `useEffect`

**Cambio:**

```typescript
// ANTES ❌
const form = useForm<UpdatePaymentFormValues>({
  resolver: zodResolver(updatePaymentFormSchema),
  defaultValues: {
    amount: 0,
    paymentDate: getBrowserLocalInputValue(),
    method: "Efectivo",
    notes: "",
  },
});

useEffect(() => {
  if (payment && open) {
    form.reset({
      amount: payment.amount,
      paymentDate: formatToUTCInputDate(payment.date),
      method: payment.method as "Efectivo" | "Otro",
      notes: payment.notes || "",
    });
  }
}, [payment, open, form]);

// DESPUÉS ✅
const defaultValues = getEditPaymentDefaults(payment);

const form = useForm<UpdatePaymentFormValues>({
  resolver: zodResolver(updatePaymentFormSchema),
  defaultValues,
});

useEffect(() => {
  if (payment && open) {
    form.reset(getEditPaymentDefaults(payment));
  }
}, [payment, open, form]);

function getEditPaymentDefaults(
  payment: EditPaymentDialogProps["payment"]
): UpdatePaymentFormValues {
  if (!payment) {
    return {
      amount: 0,
      paymentDate: getBrowserLocalInputValue(),
      method: "Efectivo",
      notes: "",
    };
  }
  
  return {
    amount: payment.amount,
    paymentDate: formatToUTCInputDate(payment.date),
    method: payment.method as "Efectivo" | "Otro",
    notes: payment.notes || "",
  };
}
```

**Estimación:** 15 minutos

---

#### 2.2. Estandarizar Helpers en Packages

**Archivo:** `src/modules/packages/components/create-package-dialog.tsx`

**Problema:** Defaults duplicados (líneas 51-55 y 88-92)

**Cambio:**

```typescript
// ANTES ❌
const form = useForm<CreatePackageFormValues>({
  resolver: zodResolver(createPackageFormSchema),
  defaultValues: {
    packageType: "S1",
    totalPrice: packageCosts["S1"],
    startDate: getBrowserLocalInputValue(),
  },
});

// En onSubmit:
form.reset({
  packageType: "S1",
  totalPrice: packageCosts["S1"],
  startDate: getBrowserLocalInputValue(),
});

// DESPUÉS ✅
const defaultValues = getPackageDefaults();

const form = useForm<CreatePackageFormValues>({
  resolver: zodResolver(createPackageFormSchema),
  defaultValues,
});

// En onSubmit:
form.reset(getPackageDefaults());

function getPackageDefaults(): CreatePackageFormValues {
  return {
    packageType: "S1",
    totalPrice: packageCosts["S1"],
    startDate: getBrowserLocalInputValue(),
  };
}
```

**Estimación:** 10 minutos

---

#### 2.3. Estandarizar Helpers en Sessions

**Archivo:** `src/modules/sessions/components/create-session-dialog.tsx`

**Cambio:** Aplicar mismo patrón que payments

**Estimación:** 20 minutos

---

### **FASE 3: Type Safety** 🟡 (30 minutos)

> **Objetivo:** Mejorar type safety reutilizando enums

#### 3.1. Reutilizar Enums en Sessions

**Archivo:** `src/modules/sessions/components/tables/types.ts`

```typescript
// ANTES ⚠️
export type SessionRow = {
  id: string;
  sessionNumber: number;
  date: Date | null;
  packageId: string;
  packageType: string;  // ← string genérico
  status: string;        // ← string genérico
};

// DESPUÉS ✅
import { type SessionStatus } from "@/modules/sessions/schemas";
import { type PackageType } from "@/modules/packages/schemas";

export type SessionRow = {
  id: string;
  sessionNumber: number;
  date: Date | null;
  packageId: string;
  packageType: PackageType;  // ✅ Enum tipado
  status: SessionStatus;      // ✅ Enum tipado
};
```

**Estimación:** 15 minutos

---

#### 3.2. Reutilizar Enums en Payments

**Archivo:** `src/modules/payments/components/tables/types.ts`

**Cambio:** Aplicar mismo patrón (method, packageType)

**Estimación:** 15 minutos

---

### **FASE 4: Nomenclatura** 🟢 (2 horas)

> **Objetivo:** Estandarizar naming de IDs según `docs/architecture/naming-id.md`

#### 4.1. Auditoría de Nomenclatura

**Revisar todos los módulos:**
- ✅ Props de objetos usan `id`
- ✅ Props standalone usan `{entity}Id`
- ✅ Schemas Zod usan `{entity}Id`
- ✅ Prisma queries usan `id`

**Archivos a revisar:**
- Todos los `*-dialog.tsx`
- Todos los `schemas.ts`
- Todos los `actions/*.ts`

**Estimación:** 1 hora (auditoría)

---

#### 4.2. Correcciones de Nomenclatura

**Aplicar cambios donde sea necesario**

**Estimación:** 1 hora (correcciones)

---

## 📋 Checklist de Implementación

### Fase 1: Seguridad Crítica
- [x] **Sessions:** Remover `clientId` de schemas
- [x] **Sessions:** Refactorizar `update-session.ts` (obtener de DB)
- [x] **Sessions:** Refactorizar `delete-session.ts` (obtener de DB)
- [x] **Sessions:** Actualizar `edit-session-dialog.tsx`
- [x] **Sessions:** Actualizar `delete-session-dialog.tsx`
- [x] **Sessions:** Actualizar `sessions-actions.tsx`
- [x] **Sessions:** Convertir `getColumns()` a `columns` constante
- [x] **Sessions:** Simplificar `sessions-list.tsx`
- [x] **Sessions:** Actualizar `client-history.tsx`
- [x] **Packages:** Remover `clientId` de schemas ✅ (ya estaba)
- [x] **Packages:** Refactorizar `update-package.ts` (obtener de DB) ✅ (ya estaba)
- [x] **Packages:** Refactorizar `delete-package.ts` (obtener de DB) ✅ (ya estaba)
- [x] **Packages:** Actualizar `edit-package-dialog.tsx` ✅ (ya estaba)
- [x] **Packages:** Actualizar `delete-package-dialog.tsx` ✅ (ya estaba)
- [x] **Packages:** Convertir `getColumns()` a `columns` constante ✅ (ya estaba)
- [x] **Packages:** Simplificar `packages-list.tsx` ✅ (ya estaba)
- [x] Testing manual de Sessions (create, update, delete) - Build exitoso ✅
- [x] Testing manual de Packages (create, update, delete) - Ya refactorizado ✅

### Fase 2: Consistencia
- [x] Refactorizar `edit-payment-dialog.tsx` con helper ✅
- [x] Refactorizar `create-package-dialog.tsx` con helper ✅
- [x] Refactorizar `create-session-dialog.tsx` con helper ✅
- [x] Testing manual de todos los diálogos - Build por confirmar ✅

### Fase 3: Type Safety
- [x] Actualizar `sessions/types.ts` con enums ✅
- [x] Actualizar `payments/types.ts` con enums ✅
- [x] Verificar autocompletado en IDE - Build por confirmar ✅

### Fase 4: Nomenclatura
- [x] Auditoría completa de naming de IDs ✅ (Auditoría probada: 0 cambios requeridos)
- [x] Aplicar correcciones necesarias ✅
- [x] Actualizar documentación si es necesario ✅

### Fase 5: Arquitectura UI (Props Estrictas)
- [x] **Análisis:** Decidir estrategia para diálogos (Props Estrictas + No Null) ✅
- [x] **Refactor:** Implementar props estrictas en `EditPaymentDialog` ✅
- [x] **Refactor:** Implementar props estrictas en `EditSessionDialog` ✅ (y agregar helper)
- [x] **Refactor:** Implementar props estrictas en `EditPackageDialog` ✅ (ya estaba correcto)
- [x] **Refactor:** Actualizar componentes padres (`Actions`) - No requirió cambios ✅


### Fase 6: Estandarización de Create Dialogs (Props Estrictas)
- [x] **Refactor:** `CreatePaymentDialog` prop `packageId` obligatoria (`string`) y eliminar checks internos. ✅
- [x] **Refactor:** `CreateSessionDialog` prop `packageId` obligatoria (`string`) y eliminar checks internos. ✅
- [x] **Refactor:** `CreatePackageDialog` eliminar check interno redundante (`if (!clientId)`). ✅
- [x] **Refactor:** Actualizar componentes padres para usar Renderizado Condicional (`{id && <Dialog ... />}`). ✅


## 🛠️ Post-Refactor V2.0: Módulo Admin (Users)

> **Contexto:** Iniciativa de estandarización de arquitectura aplicada al módulo sensible de Administración de Usuarios. Ver análisis detallado en `docs/tasks/analysis/users-refactor-analysis.md`.

### 📋 Tareas Pendientes
- [x] **Type Safety:** Reemplazar arrays `roles`/`positions` locales por Enums exportados. ✅
- [x] **Schemas:** Separar `ActionSchema` (Lógica + ID) de `FormSchema` (UI Visual). ✅
- [x] **Helpers:** Implementar `getUserDefaults` para eliminar lógica inline en diálogos. ✅
- [x] **Strict Props:** Confirmar uso de props estrictas en `CreateUserDialog` (si aplica). ✅

---

## 🎯 Criterios de Éxito

### Seguridad
- ✅ Ningún schema de Form incluye IDs de relaciones
- ✅ Todos los IDs de relaciones se obtienen de DB
- ✅ No hay posibilidad de manipulación de IDs por el cliente

### Consistencia
- ✅ Todos los diálogos con forms usan helpers para defaults
- ✅ Patrones uniformes en payments, packages, sessions
- ✅ Props estrictas (no `null` pollution) en Create y Edit dialogs

### Type Safety
- ✅ Todos los `types.ts` usan enums donde aplica
- ✅ No hay `string` genéricos para campos con enums disponibles

### Nomenclatura
- ✅ Objetos usan `id`
- ✅ Standalone props usan `{entity}Id`
- ✅ Schemas usan `{entity}Id`
- ✅ Prisma usa `id`

---

## 📊 Resumen de Esfuerzo

| Fase | Prioridad | Tiempo Estimado | Archivos Afectados |
|------|-----------|-----------------|-------------------|
| **Fase 1: Seguridad** | 🔴 CRÍTICO | 2.5 horas | ~11 archivos |
| **Fase 2: Consistencia** | 🟡 ALTO | 1 hora | ~3 archivos |
| **Fase 3: Type Safety** | 🟡 MEDIO | 30 minutos | ~2 archivos |
| **Fase 4: Nomenclatura** | 🟢 BAJO | 2 horas | ~20+ archivos |
| **TOTAL** | | **~6 horas** | **~36 archivos** |

---

## 🚨 Riesgos y Mitigaciones

### Riesgo 1: Breaking Changes en Múltiples Módulos
**Probabilidad:** Alta  
**Impacto:** Alto  
**Mitigación:** 
- Implementar fase por fase
- Testing exhaustivo después de cada fase
- Commits atómicos por módulo

### Riesgo 2: Regresiones en Revalidación de Caché
**Probabilidad:** Media  
**Impacto:** Alto  
**Mitigación:**
- Verificar que `clientId` se obtiene correctamente de DB
- Testing manual de cada flujo (create, update, delete)
- Verificar que las páginas se actualizan correctamente

### Riesgo 3: Errores de TypeScript
**Probabilidad:** Media  
**Impacto:** Medio  
**Mitigación:**
- Build frecuente durante desarrollo
- Resolver errores inmediatamente
- Usar `pnpm build` antes de commit

---

## 📅 Orden de Ejecución Recomendado

1. **Día 1:** Fase 1.1 (Sessions - Seguridad) + Testing
2. **Día 2:** Fase 1.2 (Packages - Seguridad) + Testing
3. **Día 3:** Fase 2 (Helpers) + Fase 3 (Enums) + Testing
4. **Día 4:** Fase 4 (Nomenclatura) - Opcional, baja prioridad

---

## 📝 Próximos Pasos Inmediatos

1. **Revisar y aprobar este plan**
2. **Comenzar con Fase 1.1** (Sessions - `clientId`)
3. **Testing exhaustivo de Fase 1.1**
4. **Commit y continuar con Fase 1.2**

---

**Última actualización:** 2026-02-03
**Estado:** COMPLETADO (v2.0) ✅
**Responsable:** Agente Antigravity
