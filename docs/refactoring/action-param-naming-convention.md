# 📝 Estandarización de Parámetros en Server Actions

## 🚨 Hallazgo: Inconsistencia en Naming
Se detectó una mezcla de convenciones para el nombre del argumento principal en las Server Actions del módulo `package-definitions`:
- **`data`**: Usado en `create` y `update`.
- **`input`**: Usado en `delete` y `toggle`.

## 🔍 Análisis Comparativo

### 1. Vs. Otros Módulos (`users`, `clients`)
- **Estado**: Usan mayoritariamente `data`.
- **Observación**: `users` contiene deuda técnica (schemas definidos inline dentro de actions, violando reglas), por lo que **no debe considerarse la fuente de verdad**.

### 2. Vs. Reglas del Proyecto (`rules/schemas.md`)
- **Flujo Definido**: `UI (strings) → Action(input: ActionInput) → safeParse → Logic(data: ActionValues)`.
- **Semántica**: El término `input` es semánticamente más correcto para la entrada "cruda" de la función antes de validación.
- **Tipado**: Los tipos generados por Zod llevan el sufijo `Input` (ej. `CreatePackageDefInput`), haciendo que `input: CreatePackageDefInput` sea más natural y auto-documentado.

## ✅ Recomendación / Estándar Aceptado
Para `package-definitions` y futuros refactors, se debe estandarizar el uso de **`input`** como nombre del parámetro de la Server Action.

**Razones:**
1.  **Semántica**: Refleja que es la entrada externa (boundary).
2.  **Consistencia**: Alineado con el sufijo de los tipos (`*Input`).
3.  **Calidad**: `package-definitions` tiene una estructura de schemas más limpia y correcta que `users`, por lo que debe marcar el estándar a seguir.

---
*Fecha: 13/02/2026*

## 🚀 Plan de Acción & To-Do List

### 1. Migración de Server Actions (Param: `input`)
Objetivo: Estandarizar el parámetro de entrada de **todas** las Server Actions a `input` en lugar de `data`.

#### Módulo: Package Definitions
- [x] `create-package-def.ts` (`data` → `input`)
- [x] `update-package-def.ts` (`data` → `input`)
- [x] `delete-package-definition.ts` (Ya usa `input` - Verificar)
- [x] `toggle-package-status.ts` (Ya usa `input` - Verificar)

#### Módulo: Users
- [x] `create-user.ts`
- [x] `update-user.ts`
- [x] `delete-user.ts`

#### Módulo: Clients
- [x] `create-client.ts`
- [x] `update-client.ts`
- [x] `delete-client.ts`

#### Módulo: Packages
- [x] `create-package.ts`
- [x] `update-package.ts`
- [x] `delete-package.ts`
- [x] `terminate-package.ts`

#### Módulo: Payments
- [x] `create-payment.ts`
- [x] `update-payment.ts`
- [x] `delete-payment.ts`

#### Módulo: Sessions
- [x] `create-session.ts`
- [x] `update-session.ts`
- [x] `update-session-status.ts`
- [x] `delete-session.ts`

### 2. Refactor de Schemas (Deuda Técnica)
Objetivo: Centralizar schemas inline y corregir importaciones.

- [x] **Users / Delete User Schema**
  - [x] Mover `deleteUserSchema` (actualmente inline en `delete-user.ts`) a `src/modules/users/schemas.ts`.
  - [x] Exportar `DeleteUserInput` (o similar) desde `schemas.ts`.
  - [x] Actualizar `delete-user.ts` para importar schema y tipo.
