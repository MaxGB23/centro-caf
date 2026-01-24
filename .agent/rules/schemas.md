---
trigger: model_decision
description: Apply when defining Zod schemas, validation logic, types, or domain contracts.
---

# 📄 Schemas Rules

## 1. Centralization
- **Required**: ALL schemas (UI & Actions) MUST live in `src/modules/[module]/schemas.ts`.
- **Forbidden**: Defining `z.object` inside Action `.ts` files.

## 2. Hierarchy
1. `*FormSchema`: UI fields only (no IDs).
2. `*ActionSchema`: extends `FormSchema` + IDs/Server fields.

## 3. Usage
- Actions ONLY import Schema/Type.
- Actions MUST call `safeParse`.