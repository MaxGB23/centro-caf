# 📊 Análisis: Estrategia de Tipos y Validación

> **Objetivo:** Documentar la arquitectura actual de tipos (Zod vs Prisma) y las estrategias de conversión numérica para definir un plan de unificación.

---

## 🎯 Problema 1: Conversión de Tipos Numéricos

### Estado Actual
Actualmente usamos **tres enfoques diferentes** para manejar campos numéricos (`age`, `amount`, `totalPrice`):

#### Enfoque A: `z.coerce.number()` (Actual en Clients/Packages/Payments)
```typescript
// schemas.ts
age: z.coerce.number().min(1, "La edad es requerida")
totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0")
```

**Características:**
- ✅ Simple y directo
- ✅ Funciona bien con `z.input<>` (acepta strings)
- ⚠️ Coerción implícita (puede ocultar bugs)
- ❌ Conversión manual en el frontend: `Number(amount)`

#### Enfoque B: `z.preprocess()` (Recomendado en docs)
```typescript
// Propuesta
amount: z.preprocess(
  (val) => Number(val),
  z.number().positive()
)
```

**Características:**
- ✅ Explícito y centralizado
- ✅ Elimina `Number()` del frontend
- ✅ Punto único de transformación
- ⚠️ Más verboso

#### Enfoque C: `valueAsNumber` (RHF nativo)
```tsx
// En el componente
<input type="number" {...register("amount", { valueAsNumber: true })} />
```

**Características:**
- ✅ Transformación en el binding
- ❌ Devuelve `NaN` si está vacío
- ❌ Requiere schema estricto: `z.number().positive()`
- ❌ No funciona con `Controller` (nuestro caso)

### Decisión Arquitectónica Recomendada

**Mantener `z.coerce.number()` PERO eliminar conversiones manuales en el frontend.**

**Razón:**
1. Ya está implementado en todos los módulos
2. Funciona perfectamente con `z.input<>` y `z.infer<>`
3. La conversión manual `Number(amount)` es redundante si el schema ya hace coerción
4. Más limpio que `z.preprocess` para casos simples

**Acción:**
- Eliminar `Number(amount)`, `Number(totalPrice)`, `Number(age)` de todos los `onSubmit`
- Confiar en que Zod haga la coerción en el `safeParse` de la Action

---

## 🎯 Problema 2: Dualidad de Tipos de Dominio

### Estado Actual: Shadowing de Tipos

Tenemos **dos definiciones del mismo concepto** compitiendo:

#### En UI (TanStack Table, Filters, Columns)
```typescript
// src/modules/clients/schemas.ts
export type Client = z.infer<typeof clientSchema>; // ❌ Manual, puede desincronizarse

// Usado en:
export const columns: ColumnDef<Client>[] = [...]
table: Table<Client>
```

#### En Actions (Server)
```typescript
// src/modules/clients/actions/create-client.ts
import { Client } from "@prisma/client"; // ✅ Fuente de verdad (DB)

export async function createClient(...): Promise<ActionResult<Client>> {
  // Retorna tipo de Prisma
}
```

### El Conflicto

**Problema:** Dos tipos llamados `Client` en diferentes contextos.
- **Zod `Client`:** Definido manualmente en `schemas.ts` (para tablas)
- **Prisma `Client`:** Generado automáticamente desde el schema de DB

**Riesgo:**
- Si cambias la DB (añades un campo), Prisma se actualiza automáticamente.
- Pero el `clientSchema` de Zod **NO**, causando desincronización.

### Ejemplo Real

```typescript
// schemas.ts (Zod)
export const clientSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number(),
  // ... 10 campos más
});
export type Client = z.infer<typeof clientSchema>; // ❌ Duplicación

// prisma/schema.prisma
model Client {
  id       String
  name     String
  age      Int
  newField String? // ⚠️ Si añades esto, Zod NO se entera
}
```

### Arquitecturas Posibles

#### Opción A: Prisma como Fuente de Verdad (Recomendado)
```typescript
// schemas.ts
import type { Client } from "@prisma/client";
// Ya no exportamos type Client = z.infer<...>

// Solo usamos Zod para VALIDACIÓN de inputs
export const createClientFormSchema = z.object({...});
export const updateClientFormSchema = z.object({...});
```

**Ventajas:**
- ✅ Un solo tipo de dominio
- ✅ Sincronización automática con DB
- ✅ Menos mantenimiento

**Desventajas:**
- ❌ Prisma genera TODOS los campos (incluyendo sensibles como `password`)
- ❌ Necesitas crear DTOs si quieres ocultar campos en la UI

#### Opción B: Zod como Fuente de Verdad (Actual)
```typescript
// schemas.ts
export const clientSchema = z.object({...}); // DTO manual
export type Client = z.infer<typeof clientSchema>;
```

**Ventajas:**
- ✅ Control total sobre qué campos exponer
- ✅ Puedes crear "vistas" personalizadas (ej: `ClientListItem`, `ClientDetail`)

**Desventajas:**
- ❌ Mantenimiento manual (duplicación)
- ❌ Riesgo de desincronización

#### Opción C: Híbrido (Modelo de Oro - Users)
```typescript
// schemas.ts
import type { User } from "@prisma/client";

// Para UI: Usamos Prisma directamente O creamos un DTO explícito
export type UserData = Readonly<Pick<User, "id" | "name" | "email" | "role">>;

// Para Forms: Solo Zod
export const createUserFormSchema = z.object({...});
export type CreateUserFormValues = z.input<typeof createUserFormSchema>;
```

**Ventajas:**
- ✅ Prisma para entidades completas
- ✅ Zod para validación de inputs
- ✅ DTOs explícitos cuando se necesita filtrar campos

**Desventajas:**
- ⚠️ Requiere disciplina (saber cuándo usar cada uno)

---

## 🏗️ Estrategia Recomendada (Unificación)

### Fase 1: Conversión Numérica (Quick Win)
**Objetivo:** Eliminar conversiones manuales redundantes.

**Módulos afectados:**
- `clients` (age)
- `packages` (totalPrice)
- `payments` (amount)
- `sessions` (si aplica)

**Acción:**
1. Mantener `z.coerce.number()` en schemas
2. Eliminar `Number(...)` de todos los `onSubmit` en diálogos
3. Confiar en `safeParse` de la Action para hacer la coerción

**Impacto:** Bajo riesgo, alto valor (código más limpio)

---

### Fase 2: Unificación de Tipos de Dominio (Arquitectura)
**Objetivo:** Eliminar shadowing Zod vs Prisma.

**Estrategia por módulo:**

#### Clients
```typescript
// ANTES (schemas.ts)
export const clientSchema = z.object({...});
export type Client = z.infer<typeof clientSchema>; // ❌ Eliminar

// DESPUÉS
import type { Client } from "@prisma/client";
// Usar Prisma Client directamente en tablas/UI
```

#### Payments
```typescript
// ANTES: No tiene tipo de dominio en schemas
// DESPUÉS: Importar de Prisma
import type { Payment } from "@prisma/client";
```

#### Sessions
```typescript
// Similar a Payments
import type { Session } from "@prisma/client";
```

#### Users (Ya implementado correctamente)
```typescript
// users/schemas.ts
// ✅ No exporta type User = z.infer<...>
// ✅ Solo schemas de formularios
```

**Acción:**
1. Eliminar definiciones manuales de tipos de dominio en `schemas.ts`
2. Importar tipos de Prisma en tablas/columnas
3. Mantener Zod SOLO para validación de formularios

**Impacto:** Medio riesgo (requiere testing), alto valor (arquitectura limpia)

---

## 📋 Resumen Ejecutivo

| Concepto | Estado Actual | Estado Deseado |
|----------|---------------|----------------|
| **Conversión Numérica** | `z.coerce` + `Number()` manual | `z.coerce` sin conversión manual |
| **Tipos de Dominio (UI)** | Zod manual (`Client`, `Package`) | Prisma (`import { Client } from "@prisma/client"`) |
| **Tipos de Formularios** | Zod (`CreateClientFormValues`) | ✅ Mantener Zod |
| **Tipos en Actions** | Prisma (`Client`) | ✅ Mantener Prisma |

**Regla de Oro:**
- **Prisma** = Fuente de verdad para **entidades de dominio**
- **Zod** = Fuente de verdad para **validación de inputs**

---

## 🔒 Problema 3: Inmutabilidad de Tipos de Dominio

### El Problema: Mutaciones Accidentales en React

React depende de la **inmutabilidad** para detectar cambios y re-renderizar componentes. Si mutas un objeto directamente, React puede no detectar el cambio.

**Ejemplo del problema:**
```typescript
// En un componente
function ClientCard({ client }: { client: Client }) {
  // ❌ Mutación accidental (TypeScript NO te avisa sin Readonly)
  client.name = "Nuevo Nombre"; 
  
  // React no detecta el cambio porque la referencia del objeto no cambió
  // Resultado: UI desincronizada
}
```

### La Solución: `Readonly<>`

**Patrón Aplicado en Users (Modelo de Oro):**
```typescript
// users/schemas.ts
export type UserData = Readonly<{
  id: string;
  name: string;
  email: string;
  role: Role;
  position: string | null;
}>;
```

**Beneficios:**
1. ✅ **Prevención de mutaciones:** TypeScript te avisa si intentas modificar
2. ✅ **Mejor rendimiento:** React puede optimizar re-renders
3. ✅ **Código más seguro:** Errores detectados en compile-time, no runtime
4. ✅ **Documentación implícita:** El tipo dice "este objeto no debe cambiar"

### Dónde Aplicar `Readonly<>`

#### ✅ SÍ aplicar en:

**1. Tipos de Dominio (Props de Componentes)**
```typescript
// Clients
export type Client = Readonly<{
  id: string;
  name: string;
  age: number;
  // ...
}>;

// Usado en:
function ClientCard({ client }: { client: Client }) {
  // client.name = "X" ❌ Error de TypeScript
}
```

**2. DTOs de Retorno de Queries**
```typescript
// Si creas DTOs personalizados
export type ClientListItem = Readonly<Pick<Client, "id" | "name" | "status">>;
```

**3. Constantes y Configuraciones**
```typescript
export const PACKAGE_COSTS = {
  S1: 100,
  S5: 450,
  // ...
} as const; // Esto ya hace readonly implícito
```

#### ❌ NO aplicar en:

**1. Form Values (RHF necesita mutabilidad)**
```typescript
// ❌ NO hacer esto
export type CreateClientFormValues = Readonly<{...}>;

// ✅ Dejar así
export type CreateClientFormValues = z.input<typeof createClientFormSchema>;
```

**2. Payloads de Actions (construcción dinámica)**
```typescript
// En onSubmit, construimos el objeto dinámicamente
const payload = { clientId, ...dirtyFields }; // Necesita ser mutable
```

**3. Estado Local Mutable**
```typescript
// Dentro de funciones, cuando construyes objetos
const data = { name: "", age: 0 };
data.age = 25; // Esto está bien
```

### Estrategia Recomendada

**Para Clients, Packages, Payments, Sessions:**

```typescript
// schemas.ts (DESPUÉS de migrar a Prisma)
import type { Client } from "@prisma/client";

// Si usas Prisma directamente
export type ClientData = Readonly<Client>;

// O si creas un DTO personalizado
export type ClientListItem = Readonly<{
  id: string;
  name: string;
  status: string;
  totalDebt: number;
}>;
```

**Impacto:**
- Bajo riesgo (solo añade restricciones de tipo)
- Alto valor (previene bugs sutiles en React)

---

## 🎯 Decisión Final: `z.coerce.number()` con Mensajes Explícitos

### Estrategia Adoptada

**Usamos `z.coerce.number()` para todos los campos numéricos simples.**

**Principios:**
1. ✅ No se realizan conversiones manuales en el frontend (`Number()` eliminado)
2. ✅ El schema es el único responsable de normalizar tipos
3. ✅ Los mensajes de error se controlan explícitamente
4. ✅ `z.preprocess` queda reservado para transformaciones complejas

### Regla de Oro

> **"El frontend no transforma datos de dominio; el schema sí."**

Esta es la base de un sistema sano y mantenible.

---

## ⚠️ Riesgo Identificado: Mensajes de Error Ambiguos

### El Problema

Con `z.coerce.number().min(1)`, si el input está vacío (`""`):
- Se convierte a `0`
- Falla la validación `.min(1)` ✅
- **PERO** el mensaje es: *"Debe ser mayor o igual a 1"*
- En lugar de: *"Este campo es requerido"*

**No es un bug técnico, pero es una decisión UX implícita** que puede confundir al usuario.

### La Solución: Mensajes Explícitos

**Patrón Recomendado (Versión Afinada):**

```typescript
// ❌ ANTES (Ambiguo)
age: z.coerce.number().min(1, "La edad es requerida")

// ✅ DESPUÉS (Explícito y claro)
age: z.coerce
  .number({
    invalid_type_error: "La edad es inválida",
    required_error: "La edad es requerida",
  })
  .min(1, "La edad debe ser mayor a 0")
```

**Aplicado a todos los módulos:**

```typescript
// Clients
age: z.coerce
  .number({
    invalid_type_error: "La edad es inválida",
    required_error: "La edad es requerida",
  })
  .min(1, "La edad debe ser mayor o igual a 0") // dado el caso de un bebe de meses de nacido

// Packages
totalPrice: z.coerce
  .number({
    invalid_type_error: "El precio es inválido",
    required_error: "El precio es requerido",
  })
  .min(0, "El precio debe ser mayor o igual a 0")

// Payments
amount: z.coerce
  .number({
    invalid_type_error: "El monto es inválido",
    required_error: "El monto es requerido",
  })
  .positive("El monto debe ser mayor a 0")
```

### Beneficios de Este Enfoque

| Aspecto | Beneficio |
|---------|-----------|
| **Coerción** | ✅ Centralizada en el schema |
| **Frontend** | ✅ Sin `Number()` manual |
| **Mensajes** | ✅ Correctos y contextuales |
| **Simplicidad** | ✅ Schema sigue siendo simple |
| **DX** | ✅ Misma experiencia de desarrollo |
| **UX** | ✅ Feedback claro al usuario |

---

## 📋 Plan de Implementación Actualizado

### Fase 3.3.1: Conversión Numérica (Actualizada)

**Tareas:**
1. Eliminar `Number(...)` de todos los diálogos
2. **Mejorar schemas** con mensajes explícitos (`invalid_type_error`, `required_error`)
3. Verificar que `safeParse` en Actions funciona correctamente
4. Testing manual de validaciones en UI

**Módulos afectados:**
- `clients` (age)
- `packages` (totalPrice)
- `payments` (amount)

**Impacto:** Bajo riesgo, alto valor (mejor UX + código más limpio)

---

## 🚀 Próximos Pasos

1. Ver `to_do.md` para el plan de implementación detallado
2. Comenzar con **Fase 3.3.1** (Quick Win de alta prioridad)
3. Aplicar el patrón de mensajes explícitos en todos los schemas numéricos







Regla práctica (la que te va a ahorrar debates)

Memorizá esta:

Usá z.infer solo cuando el dato ya es confiable
Usá z.input cuando el dato cruza una frontera

Fronteras típicas:

Form → Action

Request → API

API → Service

User → System