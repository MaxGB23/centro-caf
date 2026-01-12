---
trigger: model_decision
description: Apply when defining Zod schemas, validation logic, types, or domain contracts.
---

# 📄 Schemas & Validation Rules

## 📍 Context & Key Files
- **Domain Schemas**: `src/modules/[module]/schema.ts`
- **Action Scoped Schemas**: `src/modules/[module]/actions/[action].ts`

## 1. Source of Truth
- **Domain Schemas** (`schema.ts`): Use for stable entities (`Client`, `Payment`). Represents **WHAT** the entity is.
- **Action Schemas** (Co-located): Use for specific flows (`updateParams`, `uiState`). Represents **HOW** it is used.

## 2. Organization
- **Do**: Create a generic `schema.ts` if shared by DB, API, and UI.
- **Don't**: Force a single schema if the flow requires different optionality/validation.
- **Single Responsibility**: Do not mix UI validation (e.g. "confirm password") with Domain validation in the DB schema.

## 3. Rules
- Zod is the single source of truth for validation.
- Repeating schemas is acceptable; breaking contracts is not.
- Action schemas may narrow or extend domain schemas, never contradict them.