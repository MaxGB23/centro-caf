# Análisis de Patrones: Schemas y Types

**Fecha:** 2026-02-02  
**Objetivo:** Detectar inconsistencias en la estructura de `schemas.ts` y `types.ts` en `/tables` de todos los módulos y proponer un patrón consistente para el proyecto.

---

## 📋 Resumen Ejecutivo

### Módulos Analizados
1. **`clients`** (módulo principal)
2. **`packages`** (detalle cliente)
3. **`sessions`** (detalle cliente)
4. **`payments`** (detalle cliente)
5. **`users`** (módulo admin)
6. **`package-definitions`** (módulo admin)

### Hallazgos Principales
- ✅ **Consistencia alta** en Server Actions (validación, guards, error handling)
- ⚠️ **Inconsistencias moderadas** en schemas (nomenclatura, separación Form vs Action)
- ⚠️ **Inconsistencias altas** en tipos de tabla (ubicación, nomenclatura)
- ❌ **Falta de estandarización** en tipos de dominio vs tipos de UI

---

## 🔍 Análisis por Módulo

### 1. **Clients** (Módulo Principal)

#### `schemas.ts`
```typescript
// ✅ Patrón completo y bien estructurado
export const clientSchema = z.object({...});
export type Client = z.infer<typeof clientSchema>;

export const createClientFormSchema = z.object({...});
export type CreateClientFormValues = z.input<typeof createClientFormSchema>;
export type CreateClientActionValues = z.infer<typeof createClientFormSchema>;

export const updateClientFormSchema = createClientFormSchema.extend({...});
export type UpdateClientFormValues = z.input<typeof updateClientFormSchema>;

// LEGACY - Marcado para refactor
export const updateClientActionSchema = updateClientFormSchema.extend({...});
export type UpdateClientActionValues = z.infer<typeof updateClientActionSchema>;

// ✅ Patrón PATCH implementado
export const patchClientActionSchema = updateClientFormSchema.partial().extend({...});
export type PatchClientActionInput = z.input<typeof patchClientActionSchema>;
export type PatchClientActionValues = z.infer<typeof patchClientActionSchema>;

export const deleteClientActionSchema = z.object({...});
export type DeleteClientActionValues = z.infer<typeof deleteClientActionSchema>;
```

**Observaciones:**
- ✅ Separación clara entre `FormValues` (z.input) y `ActionValues` (z.infer)
- ✅ Documentación de código legacy
- ✅ Implementación de patrón PATCH para actualizaciones parciales
- ✅ Schema de dominio (`clientSchema`) separado de schemas de operaciones
- ❌ **NO tiene archivo `types.ts` en `/tables`** (usa directamente `Client` del schema)

#### `components/tables/`
```
clients-actions.tsx
clients-columns.tsx       // ✅ Usa `Client` directamente del schema
clients-search-filter.tsx
clients-table-toolbar.tsx
clients-table.tsx
```

**Observaciones:**
- ✅ Usa el tipo de dominio `Client` directamente
- ✅ No necesita tipos intermedios porque el schema de dominio coincide con la UI

---

### 2. **Packages** (Detalle Cliente)

#### `schemas.ts`
```typescript
// ✅ Enums exportados y reutilizables
export const packageTypeEnum = z.enum(["S1", "S5", "S10", "S15", "S20"]);
export const packageStatusEnum = z.enum(["Activo", "Terminado"]);
export type PackageType = z.infer<typeof packageTypeEnum>;
export type PackageStatus = z.infer<typeof packageStatusEnum>;

// ✅ Schemas de operaciones bien estructurados
export const createPackageFormSchema = z.object({...});
export const createPackageActionSchema = createPackageFormSchema.extend({...});
export type CreatePackageFormValues = z.input<typeof createPackageFormSchema>;
export type CreatePackageActionValues = z.infer<typeof createPackageActionSchema>;

export const updatePackageFormSchema = z.object({...});
export type UpdatePackageFormValues = z.input<typeof updatePackageFormSchema>;

export const updatePackageActionSchema = updatePackageFormSchema.extend({...});
export type UpdatePackageActionValues = z.infer<typeof updatePackageActionSchema>;

export const deletePackageActionSchema = z.object({...});
export type DeletePackageActionValues = z.infer<typeof deletePackageActionSchema>;
```

**Observaciones:**
- ✅ Enums bien definidos y exportados
- ✅ Patrón consistente Form → Action
- ❌ **NO tiene schema de dominio** (no hay `packageSchema`)
- ⚠️ Depende de tipos de Prisma para el dominio

#### `components/tables/types.ts`
```typescript
import { type PackageStatus, type PackageType } from "@/modules/packages/schemas";

export type PackageRow = {
  id: string;
  type: PackageType;
  cost: number;
  paid: number;
  debt: number;
  sessionsCompleted: number;
  sessionsTotal: number;
  startDate: Date;
  status: PackageStatus;
};
```

**Observaciones:**
- ✅ Tipo específico para la tabla
- ✅ Reutiliza enums del schema
- ⚠️ **Inconsistencia:** Otros módulos no tienen este archivo
- ⚠️ Campos calculados (`debt`) mezclados con campos de DB

---

### 3. **Sessions** (Detalle Cliente)

#### `schemas.ts`
```typescript
export const sessionStatusEnum = z.enum(["Pendiente", "Asistida", "Cancelada"]);

export const createSessionFormSchema = z.object({...});
export type CreateSessionFormValues = z.input<typeof createSessionFormSchema>;
export type CreateSessionActionValues = z.infer<typeof createSessionFormSchema>;

export const updateSessionFormSchema = z.object({...});
export type UpdateSessionFormValues = z.input<typeof updateSessionFormSchema>;

export const updateSessionActionSchema = updateSessionFormSchema.extend({...});
export type UpdateSessionActionValues = z.infer<typeof updateSessionActionSchema>;

export const deleteSessionActionSchema = z.object({...});
export type DeleteSessionActionValues = z.infer<typeof deleteSessionActionSchema>;
```

**Observaciones:**
- ✅ Enum exportado
- ✅ Patrón Form → Action consistente
- ❌ **NO tiene schema de dominio**
- ⚠️ `updateSessionFormSchema` incluye `clientId` (debería estar solo en Action)

#### `components/tables/types.ts`
```typescript
export type SessionRow = {
  id: string;
  sessionNumber: number;
  date: Date | null;
  packageId: string;
  packageType: string;  // ⚠️ string genérico, no enum
  status: string;        // ⚠️ string genérico, no enum
};
```

**Observaciones:**
- ⚠️ **No reutiliza enums** del schema
- ⚠️ Tipos genéricos (`string`) en lugar de tipos específicos
- ⚠️ Mezcla datos de sesión con datos de paquete

---

### 4. **Payments** (Detalle Cliente)

#### `schemas.ts`
```typescript
export const paymentMethodEnum = z.enum(["Efectivo", "Otro"]);

export const createPaymentFormSchema = z.object({...});
export type CreatePaymentFormValues = z.input<typeof createPaymentFormSchema>;
export type CreatePaymentActionValues = z.infer<typeof createPaymentFormSchema>;

export const updatePaymentFormSchema = z.object({...});
export type UpdatePaymentFormValues = z.input<typeof updatePaymentFormSchema>;

export const updatePaymentActionSchema = updatePaymentFormSchema.extend({...});
export type UpdatePaymentActionValues = z.infer<typeof updatePaymentActionSchema>;

export const deletePaymentActionSchema = z.object({...});
export type DeletePaymentActionValues = z.infer<typeof deletePaymentActionSchema>;
```

**Observaciones:**
- ✅ Enum exportado
- ✅ Patrón Form → Action consistente
- ❌ **NO tiene schema de dominio**

#### `components/tables/types.ts`
```typescript
export type PaymentRow = {
  id: string;
  date: Date;
  amount: number;
  method: string;       // ⚠️ string genérico, no enum
  packageId: string;
  packageType: string;  // ⚠️ string genérico, no enum
  notes: string | null;
};
```

**Observaciones:**
- ⚠️ **No reutiliza enums** del schema
- ⚠️ Tipos genéricos en lugar de específicos
- ⚠️ Mezcla datos de pago con datos de paquete

---

### 5. **Users** (Módulo Admin)

#### `schemas.ts`
```typescript
export const roleEnum = z.enum(["Admin", "Editor", "Viewer"]);
export const positionEnum = z.enum(["Fisioterapeuta", "Secretaria", "Secretario", "Otro"]);

export const createUserFormSchema = z.object({...}).refine(...);
export const updateUserFormSchema = z.object({...}).refine(...);

export type CreateUserFormValues = z.input<typeof createUserFormSchema>;
export type UpdateUserFormValues = z.input<typeof updateUserFormSchema>;

// ✅ Tipo de dominio separado
export type UserData = {
  id: string;
  name: string;
  email: string;
  role: string;
  position: string;
  createdAt: Date;
};
```

**Observaciones:**
- ✅ Enums bien definidos
- ✅ Tipo de dominio (`UserData`) separado
- ⚠️ **Inconsistencia:** No hay `ActionSchema` con `userId`
- ⚠️ `UserData` usa `string` genérico para `role` y `position` (debería usar enums)
- ❌ **NO tiene archivo `types.ts` en `/tables`**

#### `components/tables/`
```
users-actions.tsx
users-columns.tsx         // ✅ Usa `UserData` del schema
users-search-filter.tsx
users-table-toolbar.tsx
users-table.tsx
```

**Observaciones:**
- ✅ Usa tipo de dominio del schema
- ⚠️ Tipo de dominio no aprovecha enums

---

### 6. **Package Definitions** (Módulo Admin)

#### `schemas.ts`
```typescript
export const packageDefSchema = z.object({
  id: z.string(),
  name: z.string(),
  sessions: z.number(),
  price: z.number(),
  status: z.enum(["Activo", "Inactivo"]),
});

export type PackageDef = z.infer<typeof packageDefSchema>;
```

**Observaciones:**
- ✅ Schema de dominio simple y claro
- ⚠️ **NO tiene schemas de operaciones** (create/update/delete)
- ⚠️ Enum de status inline (no exportado)
- ❌ **NO tiene archivo `types.ts` en `/tables`**

#### `components/tables/`
```
packages-def-actions.tsx
packages-def-columns.tsx  // ✅ Usa `PackageDef` del schema
packages-def-table.tsx
```

**Observaciones:**
- ✅ Usa tipo de dominio del schema
- ⚠️ Módulo incompleto (solo lectura, sin CRUD completo)

---

## 📊 Matriz de Comparación

| Módulo | Schema Dominio | Enums Exportados | Form Schema | Action Schema | types.ts en /tables | Usa Enums en Types |
|--------|---------------|------------------|-------------|---------------|---------------------|-------------------|
| **clients** | ✅ `clientSchema` | ❌ (inline) | ✅ | ✅ | ❌ | N/A |
| **packages** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **sessions** | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **payments** | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **users** | ⚠️ `UserData` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **package-definitions** | ✅ `packageDefSchema` | ❌ (inline) | ❌ | ❌ | ❌ | N/A |

---

## ✅ Decisiones Arquitectónicas Validadas

> **Nota:** Ver `docs/analysis/schema-types-rationale.md` para el análisis detallado de cada decisión.

### 1. **Uso de Tipos de Prisma en lugar de Schemas de Dominio Zod**
- **Módulos:** `packages`, `sessions`, `payments`
- **Decisión:** Confiar en los tipos generados por Prisma como fuente de verdad
- **Justificación:** 
  - ✅ Single source of truth (schema de Prisma)
  - ✅ Evita duplicación y desincronización
  - ✅ Type safety completo desde la DB
  - ✅ Menos mantenimiento
- **Trade-off aceptado:** Acoplamiento a Prisma, pero válido para entidades internas
- **Conclusión:** ✅ **Mantener este enfoque** - Es una práctica común y válida en Next.js/Prisma

### 2. **Archivo `types.ts` Solo en Módulos con Datos Mezclados**
- **Tienen `types.ts`:** `packages`, `sessions`, `payments`
- **NO tienen:** `clients`, `users`, `package-definitions`
- **Decisión:** Crear tipos de tabla solo cuando se mezclan datos de múltiples entidades
- **Justificación:**
  - ✅ Separación de capas (Dominio vs Presentación)
  - ✅ Desnormalización necesaria para UI eficiente
  - ✅ Evita joins en el cliente
- **Ejemplo:** `SessionRow` incluye `packageType` de la relación `ClientPackage`
- **Conclusión:** ✅ **Patrón correcto** - Documentar la regla: "Solo cuando se mezclan datos de múltiples entidades"

### 3. **Users: Omisión de ActionSchema Separado**
- **Módulo:** `users`
- **Decisión:** No separar FormSchema y ActionSchema
- **Justificación:**
  - ✅ Better-Auth ya proporciona service layer completo
  - ✅ Validación cruzada de contraseñas requiere schema unificado
  - ✅ Separación adicional sería over-engineering
- **Conclusión:** ✅ **Excepción válida** - Módulos con service layer complejo pueden omitir ActionSchema

---

## 🚨 Inconsistencias Reales a Corregir

### 1. **`clientId` en `updateSessionFormSchema`** 🔴 ALTA PRIORIDAD
- **Problema:** `sessions.updateSessionFormSchema` incluye `clientId`
- **Impacto:** 
  - ❌ Viola principio de "DB como source of truth"
  - ❌ Expone metadata innecesaria al cliente
  - ❌ Riesgo de seguridad (cliente podría manipular el ID)
- **Solución:**
  ```typescript
  // Remover clientId del FormSchema y ActionSchema
  // Obtener de DB en la action:
  const session = await prisma.sessionRecord.findUnique({
    where: { id: data.sessionId },
    include: { clientPackage: { select: { clientId: true } } }
  });
  ```
- **Acción:** 🔴 Refactorizar inmediatamente

### 2. **Falta de Reutilización de Enums en `types.ts`** 🟡 MEDIA PRIORIDAD
- **Módulos afectados:** `sessions`, `payments`
- **Problema:** Usan `string` genéricos en lugar de enums tipados
- **Impacto:**
  - ⚠️ Pérdida de type safety
  - ⚠️ Sin autocompletado en IDE
  - ⚠️ Errores de typo no detectados en compile time
- **Solución:**
  ```typescript
  // sessions/components/tables/types.ts
  import { type SessionStatus } from "@/modules/sessions/schemas";
  import { type PackageType } from "@/modules/packages/schemas";
  
  export type SessionRow = {
    // ...
    packageType: PackageType;  // ✅ En lugar de string
    status: SessionStatus;      // ✅ En lugar de string
  };
  ```
- **Acción:** 🟡 Mejorar cuando sea posible

### 3. **Nomenclatura Inconsistente** 🟢 BAJA PRIORIDAD
- **Problema:** Mezcla de convenciones (`Client`, `PackageRow`, `UserData`, `PackageDef`)
- **Impacto:** ⚠️ Confusión en nuevos desarrolladores
- **Solución propuesta:**
  - **Dominio:** `Entity` (ej: `Client`, `Package`, `Session`, `Payment`, `User`)
  - **Tabla (si difiere):** `EntityRow` (ej: `PackageRow`, `SessionRow`)
  - **Evitar:** `EntityData` (confuso con DTOs)
- **Acción:** 🟢 Estandarizar gradualmente en nuevos módulos

---

## ✅ Patrón Propuesto

### Estructura de `schemas.ts`

```typescript
import { z } from "zod";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. ENUMS Y CONSTANTES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export const entityStatusEnum = z.enum(["Activo", "Inactivo"]);
export const specificEnum = z.enum([...]);

export type EntityStatus = z.infer<typeof entityStatusEnum>;
export type SpecificType = z.infer<typeof specificEnum>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. SCHEMA DE DOMINIO (Source of Truth)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
/**
 * Schema de dominio para Entity
 * Representa la estructura completa de la entidad en el sistema
 */
export const entitySchema = z.object({
  id: z.string(),
  field1: z.string(),
  field2: z.number(),
  status: entityStatusEnum,
  createdAt: z.date(),
  // ... todos los campos del dominio
});

export type Entity = z.infer<typeof entitySchema>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. SCHEMAS DE OPERACIONES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ──────────────────────────────────────────────────────────────────────────
// 3.1 CREATE
// ──────────────────────────────────────────────────────────────────────────
/**
 * Schema para el formulario de creación
 * Solo campos que el usuario ingresa
 */
export const createEntityFormSchema = z.object({
  field1: z.string().min(1, "Campo requerido"),
  field2: z.coerce.number().min(0),
  // NO incluir: id, timestamps, relaciones
});

export type CreateEntityFormValues = z.input<typeof createEntityFormSchema>;

/**
 * Schema para la acción de creación
 * Incluye campos adicionales necesarios para la operación
 */
export const createEntityActionSchema = createEntityFormSchema.extend({
  parentId: z.string().uuid(), // Si aplica
});

export type CreateEntityActionValues = z.infer<typeof createEntityActionSchema>;

// ──────────────────────────────────────────────────────────────────────────
// 3.2 UPDATE
// ──────────────────────────────────────────────────────────────────────────
/**
 * Schema para el formulario de actualización
 * Campos editables por el usuario
 */
export const updateEntityFormSchema = z.object({
  field1: z.string().min(1),
  field2: z.coerce.number().min(0),
  status: entityStatusEnum,
  // NO incluir: id, parentId, timestamps
});

export type UpdateEntityFormValues = z.input<typeof updateEntityFormSchema>;

/**
 * Schema para la acción de actualización
 * Incluye el ID de la entidad a actualizar
 */
export const updateEntityActionSchema = updateEntityFormSchema.extend({
  entityId: z.string().uuid(),
});

export type UpdateEntityActionValues = z.infer<typeof updateEntityActionSchema>;

/**
 * Schema para actualizaciones parciales (PATCH)
 * Todos los campos opcionales
 */
export const patchEntityActionSchema = updateEntityFormSchema.partial().extend({
  entityId: z.string().uuid(),
});

export type PatchEntityActionInput = z.input<typeof patchEntityActionSchema>;
export type PatchEntityActionValues = z.infer<typeof patchEntityActionSchema>;

// ──────────────────────────────────────────────────────────────────────────
// 3.3 DELETE
// ──────────────────────────────────────────────────────────────────────────
/**
 * Schema para la acción de eliminación
 */
export const deleteEntityActionSchema = z.object({
  entityId: z.string().uuid(),
  // Incluir otros IDs si se necesitan para revalidación
  parentId: z.string().uuid().optional(),
});

export type DeleteEntityActionValues = z.infer<typeof deleteEntityActionSchema>;
```

### Estructura de `components/tables/types.ts`

**Regla:** Solo crear este archivo si el tipo de tabla difiere significativamente del schema de dominio.

```typescript
import { type EntityStatus, type SpecificType } from "@/modules/entity/schemas";

/**
 * Tipo para las filas de la tabla de entidades
 * Incluye campos calculados y datos de relaciones necesarios para la UI
 */
export type EntityRow = {
  // Campos del dominio
  id: string;
  field1: string;
  field2: number;
  status: EntityStatus; // ✅ Reutiliza enum

  // Campos calculados
  calculatedField: number;

  // Campos de relaciones (solo lo necesario para la UI)
  parentName: string;
  relatedType: SpecificType; // ✅ Reutiliza enum

  // Campos de presentación
  displayDate: Date;
};
```

**Cuándo NO crear `types.ts`:**
- Si el schema de dominio es suficiente para la tabla
- Si no hay campos calculados ni datos de relaciones
- Ejemplo: `clients`, `users`, `package-definitions`

**Cuándo SÍ crear `types.ts`:**
- Si la tabla muestra campos calculados (ej: `debt = cost - paid`)
- Si la tabla incluye datos de relaciones (ej: `packageType` en `sessions`)
- Si la estructura de la tabla difiere del dominio
- Ejemplo: `packages`, `sessions`, `payments`

---

## 🎯 Recomendaciones de Implementación

> **Nota:** Las recomendaciones se dividen en **Correcciones Necesarias** (defectos reales) y **Mejoras Opcionales** (optimizaciones).

### 🔴 Correcciones Necesarias (ALTA PRIORIDAD)

#### 1. **Refactorizar `clientId` en Sessions**
**Problema:** Violación del principio "DB como source of truth"

```typescript
// sessions/schemas.ts - ANTES ❌
export const updateSessionFormSchema = z.object({
  sessionDate: z.string()...,
  sessionTime: z.string()...,
  status: sessionStatusEnum,
  clientId: z.string().uuid(), // ❌ No debería estar aquí
});

// sessions/schemas.ts - DESPUÉS ✅
export const updateSessionFormSchema = z.object({
  sessionDate: z.string()...,
  sessionTime: z.string()...,
  status: sessionStatusEnum,
  // clientId removido
});

export const updateSessionActionSchema = updateSessionFormSchema.extend({
  sessionId: z.string().uuid(),
  // clientId también removido - se obtiene de DB
});

// sessions/actions/update-session.ts
export async function updateSession(data: UpdateSessionActionValues) {
  // Obtener clientId de la DB (source of truth)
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
  
  // Actualizar sesión...
  
  // Usar clientId de DB para revalidación
  revalidatePath(`/dashboard/cliente/${session.clientPackage.clientId}`);
}
```

**Impacto:** Seguridad + Arquitectura  
**Esfuerzo:** ~1 hora  
**Acción:** Implementar inmediatamente

---

### 🟡 Mejoras Opcionales (MEDIA PRIORIDAD)

#### 2. **Reutilizar Enums en Tipos de Tabla**
**Beneficio:** Type safety mejorado, autocompletado en IDE

```typescript
// sessions/components/tables/types.ts - ANTES ⚠️
export type SessionRow = {
  id: string;
  sessionNumber: number;
  date: Date | null;
  packageId: string;
  packageType: string;  // ⚠️ string genérico
  status: string;        // ⚠️ string genérico
};

// sessions/components/tables/types.ts - DESPUÉS ✅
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

**Aplicar también a:**
- `payments/components/tables/types.ts` (method, packageType)

**Impacto:** Type safety, DX  
**Esfuerzo:** ~30 minutos  
**Acción:** Implementar cuando se trabaje en estos módulos

#### 3. **Exportar Enums Inline**
**Beneficio:** Reutilización, consistencia

```typescript
// clients/schemas.ts - ANTES ⚠️
export const clientSchema = z.object({
  // ...
  clientStatus: z.enum(["Activo", "Inactivo"]),  // ⚠️ Inline
  packageStatus: z.enum(["Activo", "Terminado"]).nullable(),
});

// clients/schemas.ts - DESPUÉS ✅
export const clientStatusEnum = z.enum(["Activo", "Inactivo"]);
export const packageStatusEnum = z.enum(["Activo", "Terminado"]);
export type ClientStatus = z.infer<typeof clientStatusEnum>;
export type PackageStatus = z.infer<typeof packageStatusEnum>;

export const clientSchema = z.object({
  // ...
  clientStatus: clientStatusEnum,  // ✅ Reutilizable
  packageStatus: packageStatusEnum.nullable(),
});
```

**Aplicar también a:**
- `package-definitions/schemas.ts` (status enum)

**Impacto:** Reutilización  
**Esfuerzo:** ~15 minutos  
**Acción:** Implementar en próxima iteración

---

### 🟢 Optimizaciones Opcionales (BAJA PRIORIDAD)

#### 4. **Estandarizar Nomenclatura**
**Beneficio:** Consistencia, claridad

**Convención propuesta:**
- **Dominio:** `Entity` (ej: `Client`, `Package`, `Session`, `Payment`, `User`)
- **Tabla (si difiere):** `EntityRow` (ej: `PackageRow`, `SessionRow`)
- **Evitar:** `EntityData` (confuso con DTOs)

**Cambios sugeridos:**
```typescript
// users/schemas.ts - ANTES
export type UserData = {...};

// users/schemas.ts - DESPUÉS
export type User = {...};
```

**Impacto:** Claridad  
**Esfuerzo:** ~1 hora (refactor + actualizar imports)  
**Acción:** Implementar gradualmente en nuevos módulos

#### 5. **Completar Package Definitions**
**Beneficio:** Consistencia (solo si se implementa CRUD completo)

```typescript
// package-definitions/schemas.ts
export const packageDefStatusEnum = z.enum(["Activo", "Inactivo"]);
export type PackageDefStatus = z.infer<typeof packageDefStatusEnum>;

export const packageDefSchema = z.object({
  id: z.string(),
  name: z.string(),
  sessions: z.number(),
  price: z.number(),
  status: packageDefStatusEnum, // ✅ Enum exportado
});

// Si se implementa CRUD:
export const createPackageDefFormSchema = z.object({...});
export const updatePackageDefFormSchema = z.object({...});
// ...
```

**Impacto:** Consistencia (solo si se necesita CRUD)  
**Esfuerzo:** ~2 horas  
**Acción:** Solo si se requiere funcionalidad CRUD

---

### 📝 NO Implementar (Decisiones Arquitectónicas Válidas)

#### ❌ NO Crear Schemas de Dominio Zod para `packages`, `sessions`, `payments`
**Razón:** Los tipos de Prisma son suficientes y evitan duplicación  
**Mantener:** Uso de tipos generados por Prisma

#### ❌ NO Crear `types.ts` para `clients`, `users`, `package-definitions`
**Razón:** El tipo de dominio es suficiente para la tabla (no hay datos mezclados)  
**Mantener:** Uso directo del tipo de dominio en columnas

#### ❌ NO Separar FormSchema/ActionSchema en `users`
**Razón:** Better-Auth service layer hace innecesaria la separación  
**Mantener:** Schema unificado con validación cruzada

---

## 📝 Checklist de Migración

### Para cada módulo:

- [ ] **1. Enums**
  - [ ] Exportar todos los enums inline
  - [ ] Exportar tipos inferidos de enums
  - [ ] Usar enums en schemas de dominio

- [ ] **2. Schema de Dominio**
  - [ ] Crear `entitySchema` si no existe
  - [ ] Incluir todos los campos del modelo
  - [ ] Usar enums exportados
  - [ ] Exportar tipo `Entity`

- [ ] **3. Schemas de Operaciones**
  - [ ] `createEntityFormSchema` (solo campos de usuario)
  - [ ] `createEntityActionSchema` (+ relaciones)
  - [ ] `updateEntityFormSchema` (campos editables)
  - [ ] `updateEntityActionSchema` (+ entityId)
  - [ ] `patchEntityActionSchema` (opcional, para PATCH)
  - [ ] `deleteEntityActionSchema` (entityId + otros IDs)

- [ ] **4. Tipos de Tabla**
  - [ ] Evaluar si se necesita `types.ts`
  - [ ] Si SÍ: Crear `EntityRow` con enums tipados
  - [ ] Si NO: Usar `Entity` directamente en columnas

- [ ] **5. Validación**
  - [ ] Verificar que todos los enums se reutilizan
  - [ ] Verificar que no hay `string` genéricos donde debería haber enums
  - [ ] Verificar que FormSchema no incluye IDs de relaciones

---

## 🔄 Plan de Refactorización Sugerido

### Fase 1: Fundamentos (1-2 días)
1. Crear schemas de dominio faltantes (`packages`, `sessions`, `payments`)
2. Exportar todos los enums inline
3. Actualizar `UserData` → `User` con enums

### Fase 2: Tipos de Tabla (1 día)
1. Actualizar `SessionRow` y `PaymentRow` para usar enums
2. Evaluar si `clients` y `users` necesitan `types.ts`
3. Estandarizar nomenclatura a `EntityRow`

### Fase 3: Limpieza (1 día)
1. Remover `clientId` de `updateSessionFormSchema`
2. Marcar código legacy en todos los módulos
3. Completar `package-definitions` si es necesario

### Fase 4: Documentación (0.5 días)
1. Crear `docs/architecture/schema-patterns.md`
2. Actualizar `rules/schemas.md` con nuevos patrones
3. Crear ejemplos de referencia

---

## 📚 Referencias

### Archivos Analizados
- `src/modules/clients/schemas.ts`
- `src/modules/packages/schemas.ts`
- `src/modules/sessions/schemas.ts`
- `src/modules/payments/schemas.ts`
- `src/modules/users/schemas.ts`
- `src/modules/package-definitions/schemas.ts`
- `src/modules/*/components/tables/types.ts`
- `src/modules/*/components/tables/*-columns.tsx`

### Reglas Aplicadas
- `.agent/rules/schemas.md` - Validación y ubicación de schemas
- `.agent/rules/architecture.md` - Separación de capas
- `.agent/rules/stack.md` - Versiones y librerías

---

## 🎓 Conclusiones

> **Ver también:** `docs/analysis/schema-types-rationale.md` para el análisis detallado de decisiones arquitectónicas.

### Fortalezas del Proyecto ✅
1. ✅ **Server Actions muy consistentes** (validación, guards, error handling)
2. ✅ **Separación Form/Action bien implementada** en la mayoría de módulos
3. ✅ **Uso correcto de z.input vs z.infer**
4. ✅ **Documentación de código legacy**
5. ✅ **Decisiones arquitectónicas pragmáticas** (Prisma types, service layers)

### Decisiones Arquitectónicas Validadas ✅
1. ✅ **Uso de tipos de Prisma** en lugar de schemas Zod de dominio (`packages`, `sessions`, `payments`)
   - **Razón:** Single source of truth, evita duplicación
   - **Trade-off:** Acoplamiento a Prisma (aceptable para app interna)

2. ✅ **Archivo `types.ts` solo cuando se mezclan datos** de múltiples entidades
   - **Razón:** Separación de capas (Dominio vs Presentación)
   - **Patrón:** Desnormalización para UI eficiente

3. ✅ **Omisión de ActionSchema en `users`**
   - **Razón:** Better-Auth service layer proporciona abstracción suficiente
   - **Excepción:** Válida para módulos con lógica de negocio compleja

### Defectos Reales a Corregir 🔴
1. 🔴 **`clientId` en `updateSessionFormSchema`** (ALTA PRIORIDAD)
   - **Problema:** Viola principio de "DB como source of truth"
   - **Riesgo:** Seguridad + arquitectura
   - **Acción:** Refactorizar inmediatamente (~1 hora)

### Mejoras Opcionales 🟡
1. 🟡 **Reutilizar enums en `types.ts`** (`sessions`, `payments`)
   - **Beneficio:** Type safety mejorado
   - **Esfuerzo:** ~30 minutos
   - **Acción:** Implementar cuando se trabaje en estos módulos

2. 🟡 **Exportar enums inline** (`clients`, `package-definitions`)
   - **Beneficio:** Reutilización
   - **Esfuerzo:** ~15 minutos
   - **Acción:** Próxima iteración

3. 🟢 **Estandarizar nomenclatura** (`UserData` → `User`)
   - **Beneficio:** Consistencia
   - **Esfuerzo:** ~1 hora
   - **Acción:** Gradualmente en nuevos módulos

### Impacto de Implementar las Correcciones
- 🎯 **Seguridad:** Eliminación de riesgo de manipulación de IDs
- 🎯 **Type Safety:** Eliminación de `string` genéricos donde aplica
- 🎯 **Mantenibilidad:** Patrones consistentes y documentados
- 🎯 **Escalabilidad:** Fácil agregar nuevos módulos siguiendo el patrón
- 🎯 **Developer Experience:** Autocompletado y validación mejorados

### Recomendación Final
El proyecto tiene una **arquitectura sólida** con decisiones pragmáticas bien fundamentadas. Las "inconsistencias" detectadas inicialmente son en su mayoría **decisiones arquitectónicas válidas** que responden a necesidades específicas del proyecto.

**Acciones recomendadas:**
1. 🔴 **Corregir defecto de seguridad** en `sessions` (clientId)
2. 🟡 **Mejorar type safety** reutilizando enums (cuando sea conveniente)
3. 📝 **Documentar patrones** en `docs/architecture/schema-patterns.md`
4. ✅ **Mantener decisiones actuales** (Prisma types, types.ts selectivo, users sin ActionSchema)

---

**Última actualización:** 2026-02-02  
**Autor:** Análisis automatizado del proyecto con contexto arquitectónico
