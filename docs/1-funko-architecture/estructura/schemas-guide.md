# 📄 Estructura y Estándares para Zod Schemas

Este documento define las reglas obligatorias para la creación de schemas Zod en el proyecto. El objetivo es mantener una estricta separación entre las validaciones de UI (formularios) y las de Server Actions, asegurando un tipado correcto y manejo de datos consistente.

> **Referencia de Implementación**: Ver `src/modules/clients/schemas.ts` como la fuente de verdad y ejemplo a seguir.

## 📍 Ubicación y Organización

1.  **Archivo Único**: Todos los schemas de un módulo deben residir exclusivamente en `src/modules/[modulo]/schemas.ts`.
2.  **No Inline**: Está **PROHIBIDO** definir schemas `z.object({...})` dentro de los archivos de Actions o Componentes.

## 🏗️ Patrón de Diseño: 4 Capas

Cada entidad (ej. `Client`, `Package`) debe contar con 4 definiciones clave para cada operación (Create, Update, Delete):

### 1. Form Schema (UI)
Define **solo** los campos visibles y editables por el usuario en el formulario.
*   **Nombre**: `[accion][Entidad]FormSchema` (ej. `createClientFormSchema`).
*   **Uso**: `useForm<CreateClientFormValues>`.
*   **Regla**: NO incluir IDs autogenerados ni campos de auditoría.

### 2. Form Values (Type)
El tipo de datos que maneja el formulario (generalmente `string` antes de coerción).
*   **Definición**: `z.input<typeof ...FormSchema>`.
*   **Nombre**: `[accion][Entidad]FormValues`.

### 3. Action Schema (Server)
Extiende el schema del formulario para incluir datos necesarios en el servidor (IDs, tokens, timestamps).
*   **Nombre**: `[accion][Entidad]ActionSchema`.
*   **Regla**: Debe extender del FormSchema (`.extend({...})`) o ser idéntico si no hay campos extra.
*   **Validación**: Es lo que usa `safeParse` en el Server Action.

### 4. Action Types (Input vs Values)
**CRÍTICO**: Distinguir entre lo que *entra* a la función y lo que *sale* validado.

| Tipo | Definición Recomendada | Descripción |
| :--- | :--- | :--- |
| **ActionInput** | `z.input<typeof ...ActionSchema>` | Argumento de la función Server Action. Acepta strings/nulls pre-coerción. |
| **ActionValues** | `z.infer<typeof ...ActionSchema>` | Dato validado y tipado (numbers, dates reales) usado por Prisma/Lógica. |

---

## ✅ Ejemplo Práctico: Módulo "Packages"

### Definición del Schema (`src/modules/packages/schemas.ts`)

```typescript
import { z } from "zod";

// --- CREATE ---

// 1. Form Schema (UI): Solo datos del usuario
export const createPackageFormSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  // Usar z.coerce para inputs HTML que devuelven strings
  price: z.coerce.number().min(0, "Precio inválido"),
  sessions: z.coerce.number().int().positive(),
});

// 2. Form Values: Tipo para React Hook Form
export type CreatePackageFormValues = z.input<typeof createPackageFormSchema>;

// 3. Action Schema: Igual al form para Create (a veces)
export const createPackageActionSchema = createPackageFormSchema;

// 4. Action Types: Input (raw) vs Values (safe)
export type CreatePackageActionInput = z.input<typeof createPackageActionSchema>;
export type CreatePackageActionValues = z.infer<typeof createPackageActionSchema>;

// --- UPDATE ---

// 1. Form Schema (UI): Reutiliza o define campos editables
export const updatePackageFormSchema = createPackageFormSchema.partial(); // Ejemplo

// 2. Form Values
export type UpdatePackageFormValues = z.input<typeof updatePackageFormSchema>;

// 3. Action Schema: Extiende UI + ID obligatorio
export const updatePackageActionSchema = updatePackageFormSchema.extend({
  packageId: z.string().uuid(), // Campo SERVER-ONLY
});

// 4. Action Types
export type UpdatePackageActionInput = z.input<typeof updatePackageActionSchema>;
export type UpdatePackageActionValues = z.infer<typeof updatePackageActionSchema>;
```

### Uso en Server Action (`actions/update-package.ts`)

```typescript
import { 
  updatePackageActionSchema, 
  type UpdatePackageActionInput 
} from "../schemas";

// El argumento usa ActionInput (z.input) para aceptar tipos raw
export async function updatePackage(input: UpdatePackageActionInput) {
  const result = updatePackageActionSchema.safeParse(input);

  if (!result.success) {
    return { error: "Datos inválidos" };
  }

  // data ya es ActionValues (z.infer) con tipos correctos (números, fechas)
  const data = result.data; 
  
  // Logic...
}
```

## 🚫 Errores Comunes

1.  **Usar `z.infer` en el input del Action**: Provoca errores de tipo si usas `z.coerce`, ya que `z.infer` espera el tipo final (number) y el cliente envía el raw (string). **Siempre usar `z.input` para argumentos de función.**
2.  **Mezclar IDs en el Form**: Obliga al frontend a manejar campos ocultos innecesarios. El ID debe inyectarse en el Server Action o pasarse como argumento separado (bind) si es necesario, pero idealmente ser parte del `ActionInput` explícito.
3.  **No exportar los tipos**: Obliga a otros archivos a inferir tipos manualmente, rompiendo DRY.
