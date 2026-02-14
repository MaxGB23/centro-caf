# 🔄 Server Action Data Flow Pattern

Este documento establece el patrón de flujo de datos obligatorio para todas las interacciones Cliente-Servidor en el proyecto. El objetivo es garantizar la seguridad, validación de tipos y consistencia en la API de Server Actions.

## 🎯 El Patrón Fundamental

**"Input Validado (Zod) → Lógica de Negocio → Output Tipado (Prisma Entity)"**

### Reglas Clave

1.  **Entrada Insegura**: El Server Action NUNCA debe confiar en los datos que recibe.
    *   **NO**: Recibir `any`, `object` o tipos parciales de la DB.
    *   **SÍ**: Recibir un `ActionInput` derivado de un Schema Zod (`z.input`).

2.  **Validación Estricta**: El primer paso de todo Action es `safeParse`.
    *   Si falla, se retorna un error estandarizado (`VALIDATION_ERROR`).

3.  **Salida Garantizada**: El retorno siempre debe ser una Entidad de Dominio (Prisma) o `void`, envuelta en `ActionResult<T>`.

---

## 📝 Implementación Estándar

### 1. Definición de Tipos (`schemas.ts`)

```typescript
// schemas.ts
import { z } from "zod";

// Schema para la Acción (Input RAW del cliente)
export const createItemActionSchema = z.object({
  name: z.string().min(1),
  quantity: z.coerce.number().int().positive(), // Coerción para datos de forms
});

// Tipo de Entrada (lo que espera la función)
export type CreateItemActionInput = z.input<typeof createItemActionSchema>;
```

### 2. Implementación del Server Action (`actions/create-item.ts`)

```typescript
"use server";

import type { Item } from "@/core/db/generated/prisma/client"; // ✅ Tipo de Retorno = Prisma Entity
import type { ActionResult } from "@/types";
import { 
  createItemActionSchema, 
  type CreateItemActionInput 
} from "../schemas";

// Firma: Input (Zod) -> Promise<Result<PrismaEntity>>
export async function createItem(
  input: CreateItemActionInput
): Promise<ActionResult<Item>> {
  
  // 1. Validación (Runtime Check)
  const result = createItemActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: "VALIDATION_ERROR",
      error: "Datos inválidos",
    };
  }

  try {
    // 2. Lógica de Negocio (Usando datos validados)
    const { name, quantity } = result.data; // Ya son string y number reales

    const item = await prisma.item.create({
      data: { name, quantity },
    });

    // 3. Retorno Exitoso (Entidad Completa)
    return { success: true, data: item };

  } catch (error) {
    return handleActionError(error);
  }
}
```

---

## 🚫 Anti-Patrones Comunes (Qué NO hacer)

### ❌ Error 1: Usar Tipos de DB como Input
```typescript
// MAL: El cliente puede no enviar todos los campos de 'Item', o enviarlos como strings
export async function createItem(input: Item) { ... }
```

### ❌ Error 2: Validar manualmente
```typescript
// MAL: Propenso a errores y reinventar la rueda
if (!input.name || typeof input.quantity !== 'number') { ... }
```

### ❌ Error 3: Retornar objetos parciales o `any`
```typescript
// MAL: El frontend no sabe qué esperar
return { success: true, data: { id: 1 } }; 
```

## 💡 Por qué usamos este patrón

1.  **Seguridad**: Zod limpia y valida todo lo que entra. Nada llega a la DB sin pasar por el filtro.
2.  **DX (Developer Experience)**: El frontend tiene autocompletado del Input. El backend tiene autocompletado de la Entidad de retorno.
3.  **Resiliencia**: Si cambia la DB (Prisma), TypeScript avisa que el retorno del Action ya no cumple la firma, prevención de bugs antes de deploy.
