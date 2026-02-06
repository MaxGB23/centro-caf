---
trigger: model_decision
description: Apply when defining Zod schemas, validation logic, types, or domain contracts.
---

# 📄 Schemas & Validation

## 1. Centralization
- **Required**: ALL schemas (UI & Actions) MUST live in `src/modules/[module]/schemas.ts`.
- **Forbidden**: Defining `z.object` inside Action `.ts` files.

## 2. Hierarchy
1. `*FormSchema`: UI fields only (no IDs).
2. `*ActionSchema`: extends `FormSchema` + IDs/Server fields.

## 3. Source of Truth
- **Entities**: Use Prisma types (`import type { Client }`). Treat as `Readonly<>` in UI.
- **No Shadowing**: NEVER redefine domain entities with Zod (e.g. `type Client = z.infer...` 🚫).
- **Location**: All schemas/types live in `src/modules/[module]/schemas.ts`.

## 4. Server Action Pattern
Distinguish **Input** (Boundary/Raw) from **Values** (Internal/Coerced).

| Type | Definition | Context |
| :--- | :--- | :--- |
| `FormValues` | `z.input<T>` | UI Form (allows strings) |
| `ActionInput` | `z.input<T>` | Server Action Argument |
| `ActionValues` | `z.infer<T>` | Internal Logic (post-safeParse) |

**Flow**: `UI (strings)` → `Action(input: ActionInput)` → `safeParse` → `Logic(data: ActionValues)`.

## 5. Usage
- Actions ONLY import Schema/Type.
- Actions MUST call `safeParse`.

## 6. Utils & Clean Code
- **Defaults**: Centralize in `src/modules/[mod]/utils.ts` (`getCreateDefaults`, `getUpdateDefaults`).
- **Coercion**: NO `Number()` in UI. Send strings, let Zod coerce (`z.coerce.number()`).