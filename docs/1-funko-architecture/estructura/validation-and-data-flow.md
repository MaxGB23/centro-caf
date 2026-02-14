# 🔐 Validación y Flujo de Datos: Zod + Prisma

Este documento unifica los conceptos de **validación con Zod** y **flujo de datos en Server Actions**, estableciendo las reglas obligatorias para garantizar seguridad, tipado correcto y consistencia en toda la aplicación.

---

## 📑 Tabla de Contenidos

1. [🎯 Principio Fundamental](#-principio-fundamental)
   - [Flujo Completo](#flujo-completo)
   - [Responsabilidades](#responsabilidades)
2. [📍 Arquitectura de Schemas: Las 4 Capas](#-arquitectura-de-schemas-las-4-capas)
   - [1️⃣ Form Schema (UI)](#1️⃣-form-schema-ui)
   - [2️⃣ Form Values (Type)](#2️⃣-form-values-type)
   - [3️⃣ Action Schema (Server)](#3️⃣-action-schema-server)
   - [4️⃣ Action Types (Input vs Values)](#4️⃣-action-types-input-vs-values)
3. [🔄 Patrón de Server Action (Completo)](#-patrón-de-server-action-completo)
4. [⚠️ Énfasis: Doble Validación con Zod](#️-énfasis-doble-validación-con-zod)
   - [¿Por qué validar dos veces?](#por-qué-validar-dos-veces)
   - [Ejemplo de Ataque sin Validación Server](#ejemplo-de-ataque-sin-validación-server)
5. [📦 Ejemplo Completo: Módulo "Packages"](#-ejemplo-completo-módulo-packages)
6. [🚫 Errores Comunes](#-errores-comunes)
7. [💡 Beneficios de este Patrón](#-beneficios-de-este-patrón)
8. [📚 Referencias](#-referencias)
9. [✅ Checklist de Implementación](#-checklist-de-implementación)

---

## 🎯 Principio Fundamental

> **Zod valida en FRONTEND y en SERVER ACTIONS.**  
> **Prisma NO valida. Prisma ejecuta operaciones de base de datos con datos ya validados.**

### Flujo Completo

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐      ┌──────────┐
│   Usuario   │ ───▶ │ React Form   │ ───▶ │ Server      │ ───▶ │ Prisma   │
│  (UI Input) │      │ (Zod Client) │      │ Action      │      │ (DB Op)  │
└─────────────┘      └──────────────┘      │ (Zod Server)│      └──────────┘
                            │               └─────────────┘            │
                            │                      │                   │
                            ▼                      ▼                   ▼
                     ✅ Validación         ✅ Validación        ✅ Ejecución
                     (UX inmediato)        (Seguridad)          (Datos limpios)
```

### Responsabilidades

| Capa | Herramienta | Responsabilidad |
|:-----|:------------|:----------------|
| **Frontend (UI)** | **Zod** | Validar inputs del usuario antes de enviar. Proveer feedback inmediato. |
| **Server Action** | **Zod** | Re-validar SIEMPRE los datos recibidos (nunca confiar en el cliente). |
| **Base de Datos** | **Prisma** | Ejecutar operaciones CRUD con datos ya validados y tipados. |

---

## 📍 Arquitectura de Schemas: Las 4 Capas

Cada operación (Create, Update, Delete) debe tener **4 definiciones clave** en `src/modules/[modulo]/schemas.ts`:

### 1️⃣ **Form Schema** (UI)
Define **solo** los campos visibles y editables por el usuario.

```typescript
// ✅ Solo datos que el usuario puede ingresar
export const createClientFormSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  email: z.string().email("Email inválido"),
  phone: z.string().optional(),
});
```

**Reglas:**
- ❌ NO incluir IDs autogenerados (`id`, `userId`, etc.)
- ❌ NO incluir campos de auditoría (`createdAt`, `updatedAt`)
- ✅ Usar `z.coerce` para inputs HTML que devuelven strings

---

### 2️⃣ **Form Values** (Type)
El tipo de datos que maneja React Hook Form **antes** de la coerción.

```typescript
// ✅ Usa z.input para capturar el tipo RAW (strings, nulls)
export type CreateClientFormValues = z.input<typeof createClientFormSchema>;
```

**Uso:**
```typescript
const form = useForm<CreateClientFormValues>({
  resolver: zodResolver(createClientFormSchema),
});
```

---

### 3️⃣ **Action Schema** (Server)
Extiende el Form Schema para incluir datos necesarios en el servidor.

```typescript
// ✅ Extiende el schema del form + campos server-only
export const createClientActionSchema = createClientFormSchema.extend({
  // Campos adicionales que el servidor necesita (si aplica)
  // Ejemplo: sessionToken, metadata, etc.
});
```

**Reglas:**
- ✅ Debe extender del `FormSchema` (`.extend({...})`)
- ✅ Si no hay campos extra, puede ser idéntico: `export const createClientActionSchema = createClientFormSchema;`

---

### 4️⃣ **Action Types** (Input vs Values)

**CRÍTICO:** Distinguir entre lo que **entra** a la función y lo que **sale** validado.

```typescript
// ✅ Input: Lo que RECIBE la función (raw, pre-coerción)
export type CreateClientActionInput = z.input<typeof createClientActionSchema>;

// ✅ Values: Lo que USA la función (validado, post-coerción)
export type CreateClientActionValues = z.infer<typeof createClientActionSchema>;
```

| Tipo | Definición | Cuándo Usarlo |
|:-----|:-----------|:--------------|
| **ActionInput** | `z.input<typeof schema>` | Argumento de la función Server Action |
| **ActionValues** | `z.infer<typeof schema>` | Resultado de `safeParse().data` (ya validado) |

---

## 🔄 Patrón de Server Action (Completo)

### Estructura Obligatoria

```typescript
"use server";

import type { Client } from "@/core/db/generated/prisma/client"; // ✅ Tipo Prisma
import type { ActionResult } from "@/types";
import { 
  createClientActionSchema, 
  type CreateClientActionInput 
} from "../schemas";

// ✅ Firma: ActionInput (Zod) → Promise<ActionResult<PrismaEntity>>
export async function createClient(
  input: CreateClientActionInput // ← z.input (acepta raw)
): Promise<ActionResult<Client>> {
  
  // 1️⃣ VALIDACIÓN CON ZOD (Obligatoria)
  const result = createClientActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: "VALIDATION_ERROR",
      error: "Datos inválidos",
    };
  }

  // 2️⃣ LÓGICA DE NEGOCIO (Con datos validados)
  try {
    const { name, email, phone } = result.data; // ← z.infer (tipos correctos)

    // 3️⃣ OPERACIÓN PRISMA (Sin validación, solo ejecución)
    const client = await prisma.client.create({
      data: { name, email, phone },
    });

    // 4️⃣ RETORNO EXITOSO (Entidad Prisma completa)
    return { success: true, data: client };

  } catch (error) {
    return handleActionError(error);
  }
}
```

---

## ⚠️ Énfasis: Doble Validación con Zod

### ¿Por qué validar dos veces?

```
Frontend (Zod)          Server Action (Zod)         Prisma
─────────────────       ────────────────────        ──────────────
✅ UX inmediato         ✅ Seguridad                ✅ Ejecución
✅ Feedback visual      ✅ Nunca confiar            ❌ NO valida
✅ Prevenir errores     ✅ Protección contra        ✅ Solo ejecuta
                           ataques/bypasses
```

### Ejemplo de Ataque sin Validación Server

```typescript
// ❌ MAL: Solo validar en frontend
export async function createClient(input: any) {
  // Si el atacante bypasea el form, puede inyectar cualquier cosa
  const client = await prisma.client.create({ data: input }); // 💥 PELIGRO
}

// ✅ BIEN: Validar SIEMPRE en el servidor
export async function createClient(input: CreateClientActionInput) {
  const result = createClientActionSchema.safeParse(input); // 🛡️ SEGURO
  if (!result.success) return { error: "Invalid" };
  // ...
}
```

---

## 📦 Ejemplo Completo: Módulo "Packages"

### `src/modules/packages/schemas.ts`

```typescript
import { z } from "zod";

// ─────────────────────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────────────────────

// 1. Form Schema (UI)
export const createPackageFormSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  price: z.coerce.number().min(0, "Precio inválido"),
  sessions: z.coerce.number().int().positive("Sesiones debe ser positivo"),
});

// 2. Form Values
export type CreatePackageFormValues = z.input<typeof createPackageFormSchema>;

// 3. Action Schema (igual al form en este caso)
export const createPackageActionSchema = createPackageFormSchema;

// 4. Action Types
export type CreatePackageActionInput = z.input<typeof createPackageActionSchema>;
export type CreatePackageActionValues = z.infer<typeof createPackageActionSchema>;

// ─────────────────────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────────────────────

// 1. Form Schema (UI)
export const updatePackageFormSchema = createPackageFormSchema.partial();

// 2. Form Values
export type UpdatePackageFormValues = z.input<typeof updatePackageFormSchema>;

// 3. Action Schema (extiende con ID)
export const updatePackageActionSchema = updatePackageFormSchema.extend({
  packageId: z.string().uuid(), // ← Campo SERVER-ONLY
});

// 4. Action Types
export type UpdatePackageActionInput = z.input<typeof updatePackageActionSchema>;
export type UpdatePackageActionValues = z.infer<typeof updatePackageActionSchema>;
```

### `src/modules/packages/actions/create-package.ts`

```typescript
"use server";

import type { Package } from "@/core/db/generated/prisma/client";
import type { ActionResult } from "@/types";
import { 
  createPackageActionSchema, 
  type CreatePackageActionInput 
} from "../schemas";

export async function createPackage(
  input: CreatePackageActionInput
): Promise<ActionResult<Package>> {
  
  // 1. Validación Zod
  const result = createPackageActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: "VALIDATION_ERROR",
      error: "Datos inválidos",
    };
  }

  try {
    // 2. Datos validados
    const { name, price, sessions } = result.data;

    // 3. Operación Prisma (sin validación)
    const package = await prisma.package.create({
      data: { name, price, sessions },
    });

    return { success: true, data: package };

  } catch (error) {
    return handleActionError(error);
  }
}
```

### `src/modules/packages/components/create-package-dialog.tsx`

```typescript
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  createPackageFormSchema, 
  type CreatePackageFormValues 
} from "../schemas";
import { createPackage } from "../actions/create-package";

export function CreatePackageDialog() {
  const form = useForm<CreatePackageFormValues>({
    resolver: zodResolver(createPackageFormSchema), // ← Validación Zod en UI
    defaultValues: {
      name: "",
      price: "",
      sessions: "",
    },
  });

  async function onSubmit(values: CreatePackageFormValues) {
    // ✅ Valores ya validados por Zod en el cliente
    const result = await createPackage(values);
    
    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Paquete creado");
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {/* ... campos ... */}
      </form>
    </Form>
  );
}
```

---

## 🚫 Errores Comunes

### ❌ Error 1: Usar `z.infer` en el Input del Action
```typescript
// MAL: z.infer espera el tipo final (number), pero el cliente envía string
export async function createPackage(input: CreatePackageActionValues) { ... }
```

**Solución:** Siempre usar `z.input` para argumentos de función.

---

### ❌ Error 2: Usar Tipos de Prisma como Input
```typescript
// MAL: El cliente no envía todos los campos de 'Package'
export async function createPackage(input: Package) { ... }
```

**Solución:** Usar `ActionInput` derivado de Zod.

---

### ❌ Error 3: Confiar en el Cliente (No Validar en Server)
```typescript
// MAL: Si el atacante bypasea el form, puede inyectar datos maliciosos
export async function createPackage(input: any) {
  const pkg = await prisma.package.create({ data: input }); // 💥 PELIGRO
}
```

**Solución:** SIEMPRE validar con `safeParse` en el Server Action.

---

### ❌ Error 4: Incluir IDs en el Form Schema
```typescript
// MAL: El frontend no debe manejar IDs en el formulario
export const createPackageFormSchema = z.object({
  packageId: z.string().uuid(), // ← NO
  name: z.string(),
});
```

**Solución:** IDs solo en `ActionSchema`, no en `FormSchema`.

---

## 💡 Beneficios de este Patrón

| Beneficio | Descripción |
|:----------|:------------|
| **🔒 Seguridad** | Zod valida TODO lo que entra. Nada llega a Prisma sin pasar por el filtro. |
| **🎯 Tipado Completo** | Frontend y Backend tienen autocompletado. TypeScript detecta errores antes de deploy. |
| **🚀 UX Mejorado** | Validación inmediata en el cliente. Errores claros antes de enviar al servidor. |
| **🛡️ Resiliencia** | Si cambia Prisma, TypeScript avisa que el retorno del Action ya no cumple la firma. |
| **📦 DRY** | Un solo schema define validación para UI y Server. No duplicar lógica. |

---

## 📚 Referencias

- **Implementación de Referencia**: `src/modules/clients/schemas.ts`
- **Documentos Relacionados**:
  - `.agent/rules/schemas.md` - Reglas de ubicación de schemas
  - `.agent/rules/security.md` - Validación en Server Actions
  - `.agent/rules/error-handling.md` - Manejo de errores de validación

---

## ✅ Checklist de Implementación

Antes de crear un nuevo módulo, verifica:

- [ ] Todos los schemas están en `src/modules/[modulo]/schemas.ts`
- [ ] Cada operación tiene las 4 capas: FormSchema, FormValues, ActionSchema, ActionTypes
- [ ] Los tipos de Action usan `z.input` para Input y `z.infer` para Values
- [ ] Los Server Actions validan con `safeParse` como primer paso
- [ ] Los Server Actions retornan `ActionResult<PrismaEntity>`
- [ ] Los formularios usan `zodResolver` con el FormSchema
- [ ] No hay schemas inline en componentes o actions
- [ ] Los IDs y campos de auditoría NO están en FormSchema
