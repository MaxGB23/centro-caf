# Análisis de Patrones: Justificación de Decisiones Arquitectónicas

**Fecha:** 2026-02-02  
**Contexto:** Aclaraciones sobre las decisiones de diseño detectadas en el análisis de schemas y types  
**Documento relacionado:** `schema-types-pattern-analysis.md`

---

## 🎯 Objetivo

Este documento explica el **razonamiento arquitectónico** detrás de las decisiones de diseño actuales en el proyecto, complementando el análisis de patrones con el contexto de por qué las cosas son como son.

---

## 📋 Aclaraciones por Tema

### 1. **Schemas de Dominio en Módulos Secundarios**

#### Hallazgo Original
> ❌ **No tienen schema de dominio:** `packages`, `sessions`, `payments`

#### Justificación Arquitectónica

**Decisión:** Confiar en los tipos de Prisma como fuente de verdad para estas entidades.

**Razonamiento:**
```typescript
// En lugar de duplicar:
export const packageSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  packageType: z.enum([...]),
  // ... duplicando el modelo de Prisma
});

// Se usa directamente:
import type { ClientPackage } from "@/core/db/generated/prisma/client";
```

**Ventajas de este enfoque:**
1. ✅ **Single Source of Truth:** El schema de Prisma es la única definición
2. ✅ **No duplicación:** Evita mantener dos definiciones sincronizadas
3. ✅ **Type Safety:** Los tipos generados por Prisma son completos y precisos
4. ✅ **Menos mantenimiento:** Cambios en DB se reflejan automáticamente

**Desventajas:**
1. ⚠️ **Acoplamiento a Prisma:** Los tipos están ligados al ORM
2. ⚠️ **Validación runtime limitada:** No hay schema Zod para validar datos externos
3. ⚠️ **Menos documentación:** Los schemas Zod sirven como documentación viva

**Conclusión:**
Esta es una **práctica válida y común** en aplicaciones Next.js/Prisma. La decisión de usar schemas de dominio Zod vs tipos de Prisma depende del caso de uso:

- **Usar Prisma types:** Cuando la entidad es puramente interna y solo se manipula vía Prisma
- **Usar Zod schema:** Cuando se necesita validación runtime de datos externos (APIs, webhooks, etc.)

**Recomendación:**
✅ **Mantener el enfoque actual** para `packages`, `sessions`, `payments`  
⚠️ **Considerar Zod schemas** solo si en el futuro se exponen estas entidades vía API pública

---

### 2. **Archivo `types.ts` en Módulos de Detalle Cliente**

#### Hallazgo Original
> ✅ **Tienen `types.ts`:** `packages`, `sessions`, `payments`  
> ❌ **No tienen:** `clients`, `users`, `package-definitions`

#### Justificación Arquitectónica

**Decisión:** Crear tipos específicos para tablas que mezclan datos de múltiples entidades.

**Contexto:**
Los módulos de detalle cliente (`packages`, `sessions`, `payments`) necesitan mostrar información de **múltiples entidades relacionadas** en una sola tabla:

```typescript
// sessions/components/tables/types.ts
export type SessionRow = {
  // Datos de Session
  id: string;
  sessionNumber: number;
  date: Date | null;
  status: string;
  
  // Datos de Package (relación)
  packageId: string;
  packageType: string;  // ← Viene de ClientPackage
};
```

**Razonamiento:**
1. **Desnormalización para UI:** Las tablas necesitan datos de relaciones sin hacer joins en el cliente
2. **Queries optimizadas:** Los datos se obtienen con `include` en Prisma y se transforman
3. **Separación de concerns:** El tipo de dominio (Prisma) vs el tipo de presentación (UI)

**Ejemplo real:**
```typescript
// Query en get-client-sessions.ts
const sessions = await prisma.sessionRecord.findMany({
  where: { clientPackage: { clientId } },
  include: {
    clientPackage: {
      select: { packageType: true }  // ← Datos de otra entidad
    }
  }
});

// Transformación a SessionRow
return sessions.map(s => ({
  id: s.id,
  sessionNumber: s.sessionNumber,
  date: s.sessionDate,
  status: s.status,
  packageId: s.clientPackageId,
  packageType: s.clientPackage.packageType,  // ← Mezclado
}));
```

**Por qué `clients`, `users`, `package-definitions` NO tienen `types.ts`:**
- Estas tablas muestran **solo datos de su propia entidad**
- No necesitan mezclar datos de relaciones
- El tipo de dominio es suficiente para la UI

**Conclusión:**
Esta separación es **arquitectónicamente correcta** y sigue el principio de **separación de capas**:
- **Capa de Datos:** Tipos de Prisma (dominio)
- **Capa de Presentación:** `EntityRow` types (UI)

**Recomendación:**
✅ **Mantener el patrón actual**  
✅ **Documentar la regla:** "Crear `types.ts` solo cuando la tabla mezcla datos de múltiples entidades"

---

### 3. **Users: Separación Form/Action Schema**

#### Hallazgo Original
> ⚠️ **Parcial:** `users` (no tiene ActionSchema con ID)

#### Justificación Arquitectónica

**Contexto:** El módulo `users` usa Better-Auth para la gestión de usuarios, lo que introduce una capa adicional de complejidad.

**Situación actual:**
```typescript
// users/schemas.ts
export const createUserFormSchema = z.object({...});
export const updateUserFormSchema = z.object({
  id: z.string(),  // ← ID incluido en FormSchema
  // ...
});

// users/actions/update-user.ts
export async function updateUser(
  data: z.infer<typeof updateUserFormSchema>  // ← Usa FormSchema directamente
) {
  // Usa UserManagementService (Better-Auth)
}
```

**Razones de la mezcla:**

1. **Better-Auth Service Layer:**
   ```typescript
   // users/services/user-management.service.ts
   class UserManagementService {
     static async updateUserAsAdmin(data: UpdateUserFormValues) {
       // Better-Auth maneja la lógica interna
     }
   }
   ```
   - El servicio ya abstrae la complejidad
   - No hay necesidad de un schema intermedio adicional

2. **Validación de contraseña opcional:**
   ```typescript
   export const updateUserFormSchema = z.object({
     password: passwordSchema.optional().or(z.literal("")),
     confirmPassword: z.string().optional().or(z.literal("")),
   }).refine(...)  // ← Lógica compleja de validación
   ```
   - La validación cruzada requiere todos los campos en un solo schema

3. **Menos capas = menos complejidad:**
   - Para este módulo específico, un schema adicional sería over-engineering

**Conclusión:**
Esta decisión es **pragmática y válida** dado que:
- Better-Auth ya proporciona una capa de abstracción
- La validación cruzada de contraseñas requiere un schema unificado
- No hay beneficio real en separar Form/Action para este caso

**Recomendación:**
✅ **Mantener el enfoque actual** para `users`  
📝 **Documentar la excepción:** "Módulos con service layer complejo pueden omitir ActionSchema"

---

### 4. **Sessions: `clientId` en FormSchema**

#### Hallazgo Original
> ⚠️ `sessions.updateSessionFormSchema` incluye `clientId` (debería estar solo en Action)

#### Justificación Arquitectónica

**Situación actual:**
```typescript
// sessions/schemas.ts
export const updateSessionFormSchema = z.object({
  sessionDate: z.string()...,
  sessionTime: z.string()...,
  status: sessionStatusEnum,
  clientId: z.string().uuid(),  // ← ¿Por qué está aquí?
});
```

**Contexto histórico:**
Este módulo estaba **pendiente de refactor** y arrastra decisiones de diseño anteriores.

**Análisis del uso:**
```typescript
// sessions/actions/update-session.ts
export async function updateSession(data: UpdateSessionActionValues) {
  // ...
  revalidatePath(`/dashboard/cliente/${data.clientId}`);
  //                                    ↑ Necesario para revalidación
}
```

**Problema identificado:**
El `clientId` es necesario para la **revalidación de caché**, pero:
1. ❌ No debería estar en el FormSchema (el usuario no lo ingresa)
2. ✅ Debería estar en el ActionSchema (es metadata de la operación)
3. ✅ Debería obtenerse de la DB, no del cliente

**Solución correcta:**
```typescript
// sessions/schemas.ts
export const updateSessionFormSchema = z.object({
  sessionDate: z.string()...,
  sessionTime: z.string()...,
  status: sessionStatusEnum,
  // clientId removido ✅
});

export const updateSessionActionSchema = updateSessionFormSchema.extend({
  sessionId: z.string().uuid(),
  // clientId removido también ✅ - se obtiene de DB
});

// sessions/actions/update-session.ts
export async function updateSession(data: UpdateSessionActionValues) {
  // Obtener clientId de la DB (source of truth)
  const session = await prisma.sessionRecord.findUnique({
    where: { id: data.sessionId },
    include: { clientPackage: { select: { clientId: true } } }
  });
  
  // ...
  revalidatePath(`/dashboard/cliente/${session.clientPackage.clientId}`);
}
```

**Conclusión:**
Este es un **defecto arquitectónico real** que debe corregirse:
- Viola el principio de "DB como source of truth"
- Expone metadata innecesaria al cliente
- Riesgo de seguridad (cliente podría manipular el ID)

**Recomendación:**
🔴 **Refactorizar:** Remover `clientId` de schemas y obtenerlo de DB  
📝 **Aplicar patrón:** Mismo que se usa en `payments` y `packages`

---

## 🎓 Conclusiones Finales

### Decisiones Arquitectónicas Válidas ✅

1. **Confiar en tipos de Prisma** para entidades internas (`packages`, `sessions`, `payments`)
   - **Razón:** Single source of truth, menos duplicación
   - **Trade-off:** Acoplamiento a Prisma, pero aceptable para app interna

2. **Crear `types.ts` para tablas con datos mezclados** (`packages`, `sessions`, `payments`)
   - **Razón:** Separación de dominio vs presentación
   - **Patrón:** Solo cuando la tabla incluye datos de múltiples entidades

3. **Omitir ActionSchema en módulos con service layer** (`users`)
   - **Razón:** Better-Auth ya proporciona abstracción suficiente
   - **Excepción:** Válida para casos con lógica de negocio compleja

### Defectos Reales a Corregir 🔴

1. **`clientId` en `updateSessionFormSchema`**
   - **Problema:** Viola principio de DB como source of truth
   - **Solución:** Obtener de DB en la action
   - **Prioridad:** Alta (seguridad + arquitectura)

### Mejoras Opcionales 🟡

1. **Reutilizar enums en `types.ts`**
   - **Problema:** `SessionRow` y `PaymentRow` usan `string` genéricos
   - **Solución:** Importar y usar enums tipados
   - **Beneficio:** Type safety mejorado
   - **Prioridad:** Media (mejora incremental)

2. **Estandarizar nomenclatura**
   - **Problema:** `UserData` vs `PackageRow` vs `Client`
   - **Solución:** Usar `Entity` para dominio, `EntityRow` para UI
   - **Beneficio:** Consistencia
   - **Prioridad:** Baja (cosmético)

---

## 📊 Matriz de Decisiones Revisada

| Decisión | Válida | Razón | Acción |
|----------|--------|-------|--------|
| Prisma types en lugar de Zod schemas de dominio | ✅ Sí | Single source of truth | Mantener |
| `types.ts` solo en módulos con datos mezclados | ✅ Sí | Separación de capas | Mantener + Documentar |
| `users` sin ActionSchema separado | ✅ Sí | Service layer de Better-Auth | Mantener + Documentar excepción |
| `clientId` en `updateSessionFormSchema` | ❌ No | Viola DB como source of truth | Refactorizar |
| `string` genéricos en lugar de enums en `types.ts` | ⚠️ Mejorable | Pérdida de type safety | Mejorar cuando sea posible |

---

## 🎯 Recomendaciones Finales

### Patrón Propuesto Actualizado

#### 1. **Schemas de Dominio**
```typescript
// OPCIÓN A: Usar tipos de Prisma (para entidades internas)
import type { ClientPackage } from "@/core/db/generated/prisma/client";
// ✅ Usar directamente en actions

// OPCIÓN B: Crear schema Zod (para entidades expuestas externamente)
export const entitySchema = z.object({...});
export type Entity = z.infer<typeof entitySchema>;
// ✅ Usar cuando se necesita validación runtime de datos externos
```

**Regla:** Usar Prisma types por defecto, Zod schemas solo cuando se necesite validación runtime.

#### 2. **Tipos de Tabla**
```typescript
// Crear types.ts SOLO SI:
// - La tabla mezcla datos de múltiples entidades
// - Hay campos calculados complejos
// - La estructura difiere significativamente del dominio

// ✅ Reutilizar enums para type safety
import { type SessionStatus } from "@/modules/sessions/schemas";

export type SessionRow = {
  // ...
  status: SessionStatus;  // ← Enum tipado, no string
};
```

**Regla:** Crear `types.ts` solo cuando sea necesario, siempre reutilizando enums.

#### 3. **Separación Form/Action**
```typescript
// REGLA GENERAL:
// FormSchema = campos que el usuario ingresa
// ActionSchema = FormSchema + metadata de operación (IDs, etc.)

// EXCEPCIÓN:
// Módulos con service layer complejo (ej: Better-Auth)
// pueden omitir ActionSchema si no aporta valor
```

**Regla:** Separar por defecto, excepciones documentadas caso por caso.

#### 4. **IDs en Schemas**
```typescript
// ❌ NUNCA incluir IDs de relaciones en FormSchema
export const updateEntityFormSchema = z.object({
  field1: z.string(),
  // NO incluir: parentId, relatedId, etc.
});

// ✅ Incluir IDs solo en ActionSchema
export const updateEntityActionSchema = updateEntityFormSchema.extend({
  entityId: z.string().uuid(),
});

// ✅ Obtener IDs de relaciones de la DB, no del cliente
export async function updateEntity(data: UpdateEntityActionValues) {
  const entity = await prisma.entity.findUnique({
    where: { id: data.entityId },
    include: { parent: { select: { id: true } } }
  });
  
  // Usar entity.parent.id para revalidación
}
```

**Regla:** DB como source of truth para todos los IDs de relaciones.

---

## 📝 Actualización del Análisis Principal

### Cambios a realizar en `schema-types-pattern-analysis.md`:

1. **Sección "Schemas de Dominio":**
   - ✅ Cambiar de "inconsistencia" a "decisión arquitectónica válida"
   - ✅ Documentar cuándo usar Prisma types vs Zod schemas
   - ✅ Mantener recomendación como opcional, no obligatoria

2. **Sección "Archivo types.ts":**
   - ✅ Cambiar de "inconsistencia" a "patrón intencional"
   - ✅ Documentar la regla: "Solo cuando se mezclan datos de múltiples entidades"
   - ✅ Validar que `clients`, `users`, `package-definitions` NO lo necesitan

3. **Sección "Separación Form/Action en Users":**
   - ✅ Documentar como excepción válida
   - ✅ Explicar el contexto de Better-Auth
   - ✅ Establecer criterio para futuras excepciones

4. **Sección "clientId en Sessions":**
   - 🔴 Mantener como defecto real
   - 🔴 Elevar prioridad de corrección
   - 🔴 Agregar ejemplo de solución correcta

5. **Nueva Sección: "Decisiones Arquitectónicas":**
   - ✅ Documentar trade-offs conscientes
   - ✅ Explicar razonamiento de cada decisión
   - ✅ Establecer criterios para futuras decisiones similares

---

**Última actualización:** 2026-02-02  
**Autor:** Análisis contextualizado con decisiones arquitectónicas del proyecto
