---
trigger: model_decision
description: Apply for user-facing errors, toasts, authentication flows, server action errors, or centralized error mapping.
---

# ⚠️ Error Handling Rules

## 📍 Context & Key Files
- **Auth Toasts/Helpers**: `src/core/auth/`
- **Shared UI**: `src/core/ui/toast.tsx` (or similar)
- **Server Actions**: `src/modules/[module]/actions/`

## 1. Ownership & Centralization
- **Validation/Mapping**: Live close to the domain.
- **Centralization**: Only for closed domains (Auth) or highly repetitive errors (3+ times).
- **CRUDs**: Handle errors LOCALLY in component/action. Do NOT abstract unless necessary.

## 2. Authentication Errors
- Map via `mapAuthError`.
- Centralize toasts in `authToasts`.
- UI components must NOT know internal error codes.

## 3. Server Actions Errors
- ❌ **Prohibited**: 
  - Return `{ error, success }`.
  - Generic `try/catch` swallowing errors.
  - Hardcoded string errors (`throw new Error("Fail")`).
- ✅ **Mandatory**: 
  - Use `APP_ERROR_CODES` from `@/core/errors/error-codes`.
  - Use `mapActionError(error)` utility in catch blocks.
- **Pattern**:
  ```ts
  try {
     // logic
  } catch (e) { 
     throw mapActionError(e); 
  }
  ```
- **Client Handling**: Use `try/catch` in the UI handler and show `toast.error(e)`.

## 4. Semantics
- **Pages/Layouts**: `redirect("/unauthorized")` for auth failures.
- **Actions**: Throw `Error` or `Response(401)`.
- **Not Found**: Never use `notFound()` for auth issues.