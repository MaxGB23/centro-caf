---
trigger: model_decision
description: Apply for auth, sessions, roles, server actions, protected routes, Prisma queries, or sensitive data.
---

# 🔐 Security Rules

## 📍 Context & Key Files
- **Auth Config & Guards**: `src/core/auth/` (e.g. `session-guards.ts`, `role-guards.ts`)
- **DB Schema (Roles)**: `prisma/schema.prisma`
- **Middleware**: `src/middleware.ts`

## 1. Authentication Boundaries
- **Layout Level**: Session validation lives in Layouts, not pages.
- **Dashboard**: All `/dashboard` routes require active session.
- **Helpers**: Use centralized `requireSession()` / `requireAdmin()`, etc.

## 2. Authorization (RBAC)
- **Check Location**: Only where needed (Admin pages, Sensitive Actions).
- **Middleware**: UX ONLY. Never trust for security.
- **Server Actions**: MUST validate session AND role.
  ```ts
  await requireSession();
  await requireEditorOrAdmin(); // If mutating
  ```
- Read-only queries still require session validation if data is private.


## 3. Server Actions Discipline
- **Fail Secure**: Throw errors (`Unauthorized`).
- **Validation**: Zod `safeParse` is the source of truth.
- **Role Types**: Use strict unions (`"Admin" | "Editor"`), never strings/any.

## 4. Error Semantics
- **Pages**: `redirect`
- **Actions**: `throw Error`
- **Exposure**: Do not leak sensitive info in error messages.

## 5. Action Wrappers (`action-utils.ts`)
**Usa cuando necesites `user.id` `user.role` o `user.position` en lógica:**
- ✅ Audit trails (`createdBy`, `updatedBy`)
- ✅ Self-service validations ("can't delete own account")
- ✅ Filtrado por position/usuario
- ✅ Validaciones de propiedad ("solo el creador puede editar")

**NO uses si solo validas permisos sin contexto:**
```ts // ✅ Usa wrapper - necesita user.id
return adminAction(async ({ user }) => {
  if (user.id === targetId) throw new Error("Can't delete yourself");
});
// ❌ No uses wrapper - solo validación
await validateEditorOrAdmin();
```