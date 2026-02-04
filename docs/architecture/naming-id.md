# Naming Conventions: Identifiers (IDs)

Esta regla define cómo nombrar identificadores (IDs) de manera consistente en toda la aplicación.

---

## 📋 Regla General

**Usa `id` cuando el identificador es parte de un objeto. Usa `{entity}Id` cuando es un parámetro standalone o en schemas.**

### ⚡ Guía Rápida de Naming de IDs (2 minutos)

- **ID standalone** (va solo, sin objeto) $\rightarrow$ usa `{entity}Id`
  - 👉 *Ej:* `clientId`, `packageId`
  - *Por qué:* sin contexto, el nombre debe decir qué entidad identifica.

- **ID dentro de un objeto de entidad** $\rightarrow$ usa `id`
  - 👉 *Ej:* `client: { id, name }`, `package: { id, type }`
  - *Por qué:* el objeto ya da el contexto, lo específico sería redundante.

- **Schemas (Zod) y Server Actions** $\rightarrow$ siempre `{entity}Id`
  - 👉 *Ej:* `clientId: z.string().uuid()`
  - *Por qué:* son contratos de datos; deben ser explícitos y claros fuera de contexto.

- **Prisma** (where, modelos DB) $\rightarrow$ siempre `id`
  - 👉 *Ej:* `where: { id: clientId }`
  - *Por qué:* es la convención de Prisma y del modelo de base de datos.

**Conversión típica:**
1. **UI / props:** `client.id` $\rightarrow$ **Action / schema:** `clientId`
2. **DB:** `where: { id: clientId }`

> **Regla de escape:**
> Si dudas, usa `{entity}Id`. Es más explícito y nunca incorrecto.

---

## 🎯 Casos de Uso

### 1. Objetos de Entidad (Props de Componentes)

Cuando pasas un **objeto completo** como prop, usa `id`:

```typescript
// ✅ Correcto
interface EditClientDialogProps {
  client: {
    id: string;        // ← "id" porque es parte del objeto
    name: string;
    email: string;
  } | null;
}

interface EditPackageDialogProps {
  package: {
    id: string;        // ← "id" porque es parte del objeto
    type: PackageType;
    cost: number;
  } | null;
}
```

**Razón:** El contexto (`client`, `package`) ya indica qué tipo de entidad es. Usar `clientId` dentro del objeto sería redundante.

---

### 2. Parámetros Standalone (Props Simples)

Cuando pasas **solo el ID** como prop, usa el nombre específico:

```typescript
// ✅ Correcto
interface DeleteClientDialogProps {
  clientId: string;    // ← Específico porque es standalone
  open: boolean;
}

interface DeletePackageDialogProps {
  packageId: string;   // ← Específico porque es standalone
  open: boolean;
}

interface CreatePaymentDialogProps {
  packageId: string | null;  // ← Específico porque es standalone
  open: boolean;
}
```

**Razón:** Sin el contexto de un objeto, necesitas ser explícito sobre qué tipo de ID es.

---

### 3. Schemas Zod (Server Actions)

En los schemas de validación, **siempre** usa el nombre específico:

```typescript
// ✅ Correcto
export const deleteClientActionSchema = z.object({
  clientId: z.string().uuid(),
});

export const updatePackageActionSchema = z.object({
  packageId: z.string().uuid(),
  packageType: packageTypeEnum,
  totalPrice: z.coerce.number(),
  status: packageStatusEnum,
});

export const createPaymentActionSchema = z.object({
  packageId: z.string().uuid(),
  amount: z.coerce.number(),
  paymentDate: z.string(),
});
```

**Razón:** Los schemas son contratos de datos. El nombre específico hace explícito qué entidad se está referenciando.

---

### 4. Server Actions (Desestructuración)

Al desestructurar datos validados, usa el nombre del schema:

```typescript
// ✅ Correcto
export async function deleteClient(data: DeleteClientActionValues) {
  const { clientId } = result.data;  // ← Coincide con el schema
  
  const existingClient = await prisma.client.findUnique({
    where: { id: clientId },  // ← Prisma usa "id"
  });
}

export async function updatePackage(data: UpdatePackageActionValues) {
  const { packageId, packageType, totalPrice, status } = result.data;
  
  const existingPackage = await prisma.clientPackage.findUnique({
    where: { id: packageId },  // ← Prisma usa "id"
  });
}
```

**Razón:** Mantiene consistencia con los tipos TypeScript generados por Zod.

---

### 5. Prisma Queries

Prisma **siempre** usa `id` en el campo `where`:

```typescript
// ✅ Correcto
await prisma.client.findUnique({
  where: { id: clientId },  // ← Prisma usa "id", pasas la variable específica
});

await prisma.clientPackage.update({
  where: { id: packageId },  // ← Prisma usa "id", pasas la variable específica
});
```

**Razón:** Es la convención de Prisma. El campo en la base de datos se llama `id`.

---

## 📊 Tabla de Referencia Rápida

| Contexto | Nombre | Ejemplo |
|----------|--------|---------|
| **Objeto de entidad (props)** | `id` | `client: { id: string, name: string }` |
| **Parámetro standalone (props)** | `{entity}Id` | `clientId: string` |
| **Schema Zod** | `{entity}Id` | `clientId: z.string().uuid()` |
| **Server Action (desestructuración)** | `{entity}Id` | `const { clientId } = result.data` |
| **Prisma where clause** | `id` | `where: { id: clientId }` |

---

## ✅ Ejemplos Completos

### Ejemplo 1: Delete Dialog

```typescript
// Props
interface DeleteClientDialogProps {
  clientId: string;  // ← Standalone
  open: boolean;
}

// Componente
function DeleteClientDialog({ clientId }: DeleteClientDialogProps) {
  const result = await deleteClient({ clientId });  // ← Objeto para action
}

// Schema
export const deleteClientActionSchema = z.object({
  clientId: z.string().uuid(),  // ← Específico
});

// Server Action
export async function deleteClient(data: DeleteClientActionValues) {
  const { clientId } = result.data;  // ← Del schema
  
  await prisma.client.delete({
    where: { id: clientId },  // ← Prisma usa "id"
  });
}
```

---

### Ejemplo 2: Edit Dialog

```typescript
// Props
interface EditPackageDialogProps {
  package: {
    id: string;        // ← Parte del objeto
    type: PackageType;
    cost: number;
  } | null;
}

// Componente
function EditPackageDialog({ package: pkg }: EditPackageDialogProps) {
  const result = await updatePackage({
    packageId: pkg.id,  // ← Convierte "id" a "packageId" para el action
    packageType: data.packageType,
    totalPrice: data.totalPrice,
  });
}

// Schema
export const updatePackageActionSchema = z.object({
  packageId: z.string().uuid(),  // ← Específico
  packageType: packageTypeEnum,
  totalPrice: z.coerce.number(),
});

// Server Action
export async function updatePackage(data: UpdatePackageActionValues) {
  const { packageId, packageType, totalPrice } = result.data;  // ← Del schema
  
  await prisma.clientPackage.update({
    where: { id: packageId },  // ← Prisma usa "id"
    data: { packageType, totalPrice },
  });
}
```

---

## ❌ Anti-Patrones

### No uses nombres genéricos en schemas

```typescript
// ❌ Malo
export const deleteClientActionSchema = z.object({
  id: z.string().uuid(),  // ← Demasiado genérico
});

// ✅ Bueno
export const deleteClientActionSchema = z.object({
  clientId: z.string().uuid(),  // ← Específico y claro
});
```

---

### No uses nombres específicos dentro de objetos

```typescript
// ❌ Malo
interface EditClientDialogProps {
  client: {
    clientId: string;  // ← Redundante
    name: string;
  }
}

// ✅ Bueno
interface EditClientDialogProps {
  client: {
    id: string;  // ← Conciso, el contexto es claro
    name: string;
  }
}
```

---

### No renames innecesarios

```typescript
// ❌ Malo
const { packageId: id } = result.data;  // ← Renaming sin propósito

// ✅ Bueno
const { packageId } = result.data;  // ← Usa el nombre del schema
```

---

## 🎯 Resumen

1. **Objetos**: `id` (el contexto es claro)
2. **Standalone**: `{entity}Id` (necesitas ser explícito)
3. **Schemas**: `{entity}Id` (contratos de datos)
4. **Prisma**: `id` (convención de Prisma)

**Regla mnemotécnica:** Si el ID está "solo", usa el nombre específico. Si está "acompañado" (dentro de un objeto), usa `id`.