---
trigger: model_decision
description: When working with auth security, roles, permissions or sensitive data
---

## Security Rules

### 1. Authentication Boundaries
- All `/dashboard` routes require an active session.
- Session validation must live at the **layout level**, not duplicated per page.

### 2. Authorization (RBAC)
- Role checks are applied **only where needed**:
  - Admin-only pages
  - Sensitive Server Actions
- Do not block entire layouts by role unless the whole section is restricted.

### 3. Server Actions Security
- Every Server Action MUST:
  - Validate session
  - Validate role if mutating or accessing sensitive data
- UI restrictions are NOT security.

### 4. Middleware
- Middleware is **UX-only**.
- Never trust middleware for real authorization.

### 5. Error Semantics
- Pages & layouts → `redirect("/unauthorized")`
- Server Actions → throw `Error` or `Response(401)`
- Never use `notFound()` for auth failures.

### 6. Helpers
- Use centralized helpers (`requireSession`, `requireRole`)
- Avoid duplicating auth logic across files.

### 7. Principle of Least Work
- Do not duplicate auth checks across layers.
- One strong boundary is better than many weak ones.

### Auth Helpers Organization

Auth helpers must be separated by execution layer:
- `auth/page/*` → may redirect
- `auth/action/*` → must throw
- Never mix navigation logic in Server Actions

Folder structure communicates behavior.

🔐 Server Actions – Security & Error Handling
Autenticación y permisos

Todas las Server Actions deben validar sesión.

Acciones de escritura requieren rol Admin o Editor.

await requireSession();
await requireEditorOrAdmin();

Manejo de errores

❌ Prohibido:

Retornar { error }, { success }

Controlar flujo con try/catch en el server

✅ Obligatorio:

Lanzar errores con throw

throw new Error("Unauthorized");
throw new Error("Datos inválidos");

Cliente (UX)

El cliente maneja el UX con try/catch

Mostrar errores con toast o UI

try {
  await action();
} catch (e) {
  toast.error(getErrorMessage(e));
}

Validación

Zod es la fuente de verdad

Validar en el server con safeParse

Lanzar error si falla

Tipado

Usar roles tipados:

type Role = "Admin" | "Editor" | "Viewer";


Evitar any y casteos arbitrarios

Regla de oro

Las Server Actions fallan.
El cliente decide cómo mostrarlas.