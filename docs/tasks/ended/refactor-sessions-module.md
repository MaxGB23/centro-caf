# TO-DO: Unificar Módulo Sessions

**Fecha de creación:** 2026-02-03  
**Prioridad:** Media  
**Objetivo:** Estandarizar el módulo `sessions` para que siga la misma estructura y patrones que `payments` y `packages`

---

## 📋 Contexto

El módulo `sessions` actualmente tiene algunas inconsistencias con respecto a los módulos `payments` y `packages`:

### Diferencias Detectadas

#### 1. **Schemas**
- ❌ `sessions`: `updateSessionFormSchema` incluye `clientId` (no debería)
- ✅ `payments` y `packages`: No incluyen IDs de relaciones en FormSchema

#### 2. **Dialogs**
- ⚠️ `sessions`: No usa helper function para defaults
- ✅ `payments`: Usa `getPaymentDefaults()` helper
- ✅ `packages`: Usa defaults inline pero consistentes

#### 3. **Actions**
- ⚠️ `sessions`: Obtiene `clientId` del input del usuario
- ✅ `payments` y `packages`: Obtienen IDs de relaciones de la DB

---

## 🎯 Objetivos

1. **Seguridad:** Eliminar `clientId` del input del usuario
2. **Consistencia:** Seguir el mismo patrón que `payments` y `packages`
3. **Mantenibilidad:** Código más limpio y predecible
4. **Type Safety:** Mejorar tipos en `types.ts`

---

## 📝 Plan de Refactorización

### **Fase 0: Estandarizar Helpers en Payments y Packages** 🟡 PREPARACIÓN

> **Objetivo:** Asegurar que todos los diálogos de `payments` y `packages` usen helpers/mappers consistentes antes de aplicar el mismo patrón a `sessions`.

#### 0.1. Análisis de Estado Actual

**Payments:**
- ✅ `create-payment-dialog.tsx` - Usa `getPaymentDefaults()` helper
- ❌ `edit-payment-dialog.tsx` - Defaults inline en `useEffect`
- ✅ `delete-payment-dialog.tsx` - No requiere helper (sin form)

**Packages:**
- ❌ `create-package-dialog.tsx` - Defaults inline (sin helper)
- ✅ `edit-package-dialog.tsx` - Usa `getEditPackageDefaults()` helper
- ✅ `delete-package-dialog.tsx` - No requiere helper (sin form)

**Conclusión:** Necesitamos estandarizar `edit-payment-dialog.tsx` y `create-package-dialog.tsx`

---

#### 0.2. Refactorizar `edit-payment-dialog.tsx`

**Archivo:** `src/modules/payments/components/edit-payment-dialog.tsx`

**Problema:** Defaults inline en `useEffect` (líneas 69-78)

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

// Helper al final del archivo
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

**Beneficios:**
- ✅ Consistencia con `edit-package-dialog.tsx`
- ✅ Reutilización de lógica de defaults
- ✅ Código más limpio y mantenible

**Estimación:** 15 minutos

---

#### 0.3. Refactorizar `create-package-dialog.tsx`

**Archivo:** `src/modules/packages/components/create-package-dialog.tsx`

**Problema:** Defaults inline (líneas 51-55 y 88-92)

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

// Helper al final del archivo
function getPackageDefaults(): CreatePackageFormValues {
  return {
    packageType: "S1",
    totalPrice: packageCosts["S1"],
    startDate: getBrowserLocalInputValue(),
  };
}
```

**Beneficios:**
- ✅ Consistencia con `create-payment-dialog.tsx`
- ✅ DRY (Don't Repeat Yourself)
- ✅ Fácil modificar defaults en un solo lugar

**Estimación:** 10 minutos

---

#### 0.4. Validación de Fase 0

**Verificar:**
- ✅ `create-payment-dialog.tsx` - Ya usa helper ✅
- ✅ `edit-payment-dialog.tsx` - Ahora usa helper ✅
- ✅ `create-package-dialog.tsx` - Ahora usa helper ✅
- ✅ `edit-package-dialog.tsx` - Ya usa helper ✅

**Testing Manual:**
1. Crear payment → Verificar defaults
2. Editar payment → Verificar precarga de datos
3. Crear package → Verificar defaults
4. Editar package → Verificar precarga de datos

**Estimación:** 10 minutos

---

### **Fase 1: Schemas** 🔴 CRÍTICO

#### 1.1. Remover `clientId` de `updateSessionFormSchema`

**Archivo:** `src/modules/sessions/schemas.ts`

**Cambio:**
```typescript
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
  // clientId removido
});
```

**Impacto:**
- ✅ Elimina riesgo de seguridad
- ✅ Sigue principio de "DB como source of truth"
- ⚠️ Requiere cambios en action y dialog

**Estimación:** 10 minutos

---

#### 1.2. Actualizar `updateSessionActionSchema`

**Archivo:** `src/modules/sessions/schemas.ts`

**Cambio:**
```typescript
// ANTES ❌
export const updateSessionActionSchema = updateSessionFormSchema.extend({
  sessionId: z.string().uuid(),
  // clientId ya estaba en FormSchema
});

// DESPUÉS ✅
export const updateSessionActionSchema = updateSessionFormSchema.extend({
  sessionId: z.string().uuid(),
  // clientId se obtiene de DB, no del schema
});
```

**Estimación:** 5 minutos

---

### **Fase 2: Actions** 🔴 CRÍTICO

#### 2.1. Actualizar `update-session.ts`

**Archivo:** `src/modules/sessions/actions/update-session.ts`

**Cambio:**
```typescript
// ANTES ❌
export async function updateSession(data: UpdateSessionActionValues) {
  const { sessionId, sessionDate, sessionTime, status, clientId } = result.data;
  
  // ... update logic ...
  
  revalidatePath(`/dashboard/cliente/${clientId}`);
}

// DESPUÉS ✅
export async function updateSession(data: UpdateSessionActionValues) {
  const { sessionId, sessionDate, sessionTime, status } = result.data;
  
  // Obtener clientId de la DB (source of truth)
  const session = await prisma.sessionRecord.findUnique({
    where: { id: sessionId },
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

**Impacto:**
- ✅ DB como source of truth
- ✅ Validación de existencia de sesión
- ✅ Seguridad mejorada

**Estimación:** 15 minutos

---

#### 2.2. Revisar `delete-session.ts`

**Archivo:** `src/modules/sessions/actions/delete-session.ts`

**Verificar:**
- ¿Usa `clientId` del schema?
- ¿Debería obtenerlo de DB?

**Acción:**
- Si usa `clientId` del schema → Refactorizar igual que `update-session.ts`
- Si ya lo obtiene de DB → ✅ No requiere cambios

**Estimación:** 10 minutos

---

### **Fase 3: Dialogs** 🟡 MEJORA

#### 3.1. Actualizar `edit-session-dialog.tsx`

**Archivo:** `src/modules/sessions/components/edit-session-dialog.tsx`

**Cambios:**
1. Remover `clientId` de props (si existe)
2. Remover `clientId` del `onSubmit`
3. Actualizar llamada a `updateSession`

**Antes:**
```typescript
function onSubmit(data: UpdateSessionFormValues) {
  const result = await updateSession({
    sessionId,
    clientId, // ← Remover
    ...data,
  });
}
```

**Después:**
```typescript
function onSubmit(data: UpdateSessionFormValues) {
  const result = await updateSession({
    sessionId,
    ...data,
  });
}
```

**Estimación:** 15 minutos

---

#### 3.2. Estandarizar `create-session-dialog.tsx`

**Archivo:** `src/modules/sessions/components/create-session-dialog.tsx`

**Objetivo:** Seguir patrón de `payments` con helper function

**Cambio:**
```typescript
// ANTES ⚠️
const form = useForm<CreateSessionFormValues>({
  resolver: zodResolver(createSessionFormSchema),
  defaultValues: {
    packageId: packageId ?? "",
    sessionDate: getBrowserLocalInputValue(),
    sessionTime: formatToLocalInputTime(new Date()),
    status: "Pendiente",
  },
});

// DESPUÉS ✅
const defaultValues = getSessionDefaults(packageId);

const form = useForm<CreateSessionFormValues>({
  resolver: zodResolver(createSessionFormSchema),
  defaultValues,
});

useEffect(() => {
  if (packageId) {
    form.reset(getSessionDefaults(packageId));
  }
}, [packageId, form]);

// Helper function al final del archivo
function getSessionDefaults(packageId: string | null): CreateSessionFormValues {
  return {
    packageId: packageId ?? "",
    sessionDate: getBrowserLocalInputValue(),
    sessionTime: formatToLocalInputTime(new Date()),
    status: "Pendiente",
  };
}
```

**Beneficios:**
- ✅ Consistencia con `payments`
- ✅ Reutilización de defaults
- ✅ Sincronización automática con `packageId`

**Estimación:** 20 minutos

---

#### 3.3. Revisar `delete-session-dialog.tsx`

**Archivo:** `src/modules/sessions/components/delete-session-dialog.tsx`

**Verificar:**
- ¿Usa patrón consistente con `delete-payment-dialog.tsx`?
- ¿Usa `LoadingButton`?
- ¿Previene cierre durante submit?

**Acción:**
- Comparar con `delete-payment-dialog.tsx`
- Ajustar si hay diferencias

**Estimación:** 10 minutos

---

### **Fase 4: Types** 🟡 MEJORA

#### 4.1. Reutilizar enums en `types.ts`

**Archivo:** `src/modules/sessions/components/tables/types.ts`

**Cambio:**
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

**Beneficios:**
- ✅ Type safety mejorado
- ✅ Autocompletado en IDE
- ✅ Errores de typo detectados en compile time

**Estimación:** 5 minutos

---

### **Fase 5: Validación** ✅ VERIFICACIÓN

#### 5.1. Build y Tests

**Comandos:**
```bash
pnpm build
```

**Verificar:**
- ✅ No hay errores de TypeScript
- ✅ No hay errores de linting
- ✅ Build exitoso

**Estimación:** 5 minutos

---

#### 5.2. Testing Manual

**Escenarios a probar:**

1. **Crear sesión:**
   - ✅ Abre dialog
   - ✅ Llena formulario
   - ✅ Guarda correctamente
   - ✅ Revalida caché

2. **Editar sesión:**
   - ✅ Abre dialog con datos precargados
   - ✅ Modifica campos
   - ✅ Guarda cambios
   - ✅ Revalida caché
   - ✅ NO envía `clientId` en el request

3. **Eliminar sesión:**
   - ✅ Abre dialog de confirmación
   - ✅ Elimina correctamente
   - ✅ Revalida caché

**Estimación:** 15 minutos

---

## 📊 Resumen de Fases

| Fase | Prioridad | Archivos Afectados | Estimación | Impacto |
|------|-----------|-------------------|------------|---------|
| **Fase 0: Helpers** | 🟡 Preparación | `edit-payment-dialog.tsx`, `create-package-dialog.tsx` | 35 min | Consistencia en Payments/Packages |
| **Fase 1: Schemas** | 🔴 Crítico | `schemas.ts` | 15 min | Seguridad + Arquitectura |
| **Fase 2: Actions** | 🔴 Crítico | `update-session.ts`, `delete-session.ts` | 25 min | Seguridad + DB Source of Truth |
| **Fase 3: Dialogs** | 🟡 Mejora | `create-session-dialog.tsx`, `edit-session-dialog.tsx`, `delete-session-dialog.tsx` | 45 min | Consistencia + UX |
| **Fase 4: Types** | 🟡 Mejora | `types.ts` | 5 min | Type Safety |
| **Fase 5: Validación** | ✅ Verificación | N/A | 20 min | Calidad |
| **TOTAL** | | **9 archivos** | **~2.5 horas** | Alto |

---

## 🎯 Criterios de Éxito

### Funcionales
- ✅ Sesiones se crean correctamente
- ✅ Sesiones se editan correctamente
- ✅ Sesiones se eliminan correctamente
- ✅ Revalidación de caché funciona
- ✅ No se envía `clientId` desde el cliente

### Técnicos
- ✅ Build sin errores
- ✅ No hay errores de TypeScript
- ✅ No hay errores de linting
- ✅ Tipos correctamente inferidos

### Arquitectónicos
- ✅ Sigue mismo patrón que `payments` y `packages`
- ✅ DB como source of truth para IDs de relaciones
- ✅ Schemas limpios (sin IDs de relaciones en FormSchema)
- ✅ Dialogs consistentes (helper functions, useEffect)

---

## 📝 Checklist de Implementación

### Fase 0: Helpers (Payments y Packages)
- [ ] Refactorizar `edit-payment-dialog.tsx` con `getEditPaymentDefaults()`
- [ ] Refactorizar `create-package-dialog.tsx` con `getPackageDefaults()`
- [ ] Testing manual de crear/editar payments
- [ ] Testing manual de crear/editar packages

### Fase 1: Schemas
- [ ] Remover `clientId` de `updateSessionFormSchema`
- [ ] Actualizar `updateSessionActionSchema`
- [ ] Verificar que no hay otros schemas afectados

### Fase 2: Actions
- [ ] Refactorizar `update-session.ts` para obtener `clientId` de DB
- [ ] Revisar y actualizar `delete-session.ts` si es necesario
- [ ] Agregar validación de existencia de sesión

### Fase 3: Dialogs
- [ ] Actualizar `edit-session-dialog.tsx` (remover `clientId`)
- [ ] Estandarizar `create-session-dialog.tsx` (helper function)
- [ ] Revisar `delete-session-dialog.tsx` (consistencia)

### Fase 4: Types
- [ ] Importar enums en `types.ts`
- [ ] Actualizar `SessionRow` con tipos específicos

### Fase 5: Validación
- [ ] Ejecutar `pnpm build`
- [ ] Testing manual de crear sesión
- [ ] Testing manual de editar sesión
- [ ] Testing manual de eliminar sesión
- [ ] Verificar revalidación de caché

---

## 🚨 Riesgos y Mitigaciones

### Riesgo 1: Breaking Changes en Dialogs
**Probabilidad:** Media  
**Impacto:** Alto  
**Mitigación:** Testing exhaustivo de cada dialog antes de commit

### Riesgo 2: Revalidación de Caché No Funciona
**Probabilidad:** Baja  
**Impacto:** Alto  
**Mitigación:** Verificar que `clientId` se obtiene correctamente de DB

### Riesgo 3: Errores de TypeScript
**Probabilidad:** Media  
**Impacto:** Medio  
**Mitigación:** Build frecuente durante desarrollo

---

## 📚 Referencias

### Archivos de Referencia
- ✅ `src/modules/payments/schemas.ts` - Patrón de schemas
- ✅ `src/modules/payments/actions/update-payment.ts` - Patrón de actions
- ✅ `src/modules/payments/components/create-payment-dialog.tsx` - Patrón de dialogs
- ✅ `src/modules/packages/components/create-package-dialog.tsx` - Patrón alternativo

### Documentación
- `docs/analysis/schema-types-pattern-analysis.md` - Análisis de patrones
- `docs/analysis/schema-types-rationale.md` - Justificación de decisiones
- `.agent/rules/schemas.md` - Reglas de schemas
- `.agent/rules/security.md` - Reglas de seguridad

---

## 📅 Próximos Pasos

1. **Implementar Fase 0** (Preparación - Estandarizar Payments/Packages)
2. **Testing de Fase 0**
3. **Implementar Fase 1 y 2** (Crítico - Seguridad en Sessions)
4. **Testing de Fase 1 y 2**
5. **Implementar Fase 3 y 4** (Mejoras en Sessions)
6. **Testing completo**
7. **Commit y PR**
8. **Actualizar documentación** (marcar como completado)

---

**Última actualización:** 2026-02-03  
**Estado:** Pendiente  
**Responsable:** Por asignar
