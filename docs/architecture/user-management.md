This document details the current user management implementation and suggests a more robust pattern.

## Current Implementation

### Authentication Configuration (`auth.ts`)
- **Better Auth** is used for authentication.
- **Additional Fields**: `role` and `position` are defined as `additionalFields` on the `user` object.
- **Security Check**: The fields are set with `input: false`. This effectively prevents these fields from being populated directly during the `signUpEmail` client-side call or even the server-side `signUpEmail` if passed in the body, effectively acting as a security measure to ensure regular users cannot escalate their privileges during registration.

### User Creation (`create-user.ts`)
- **Flow**:
    1.  Validates Admin privileges (`validateAdmin`).
    2.  Uses `auth.api.signUpEmail` to create the user with basic info (email, password, name).
    3.  **Manual Update**: Since `role` and `position` cannot be set during sign-up (due to `input: false`), a subsequent Prisma `update` call is made to assign these values.

### User Update (`update-user.ts`)
- **Flow**:
    1.  Validates Admin privileges.
    2.  Updates user fields directly via `prisma.user.update`.
    3.  **Password Handling**: Explicitly hashes the password using `hashPassword` from `better-auth/crypto` and updates the `account` table directly via Prisma.

### Profile Update (`profile-info-page.tsx`)
- **Flow**:
    1.  Uses `authClient.updateUser` for updating the name.
    2.  Uses `authClient.changePassword` for password changes.
    3.  **Self-Service**: This relies on the Better Auth client SDK, which properly handles the logged-in user's session.

---

## Pattern Analysis & Recommendation

### Inconsistency Issues
1.  **Hybrid Approach**: You are mixing Better Auth's API (`signUpEmail`) with direct Prisma manipulation. while this works, it bypasses Better Auth's internal hooks or potential future logic for user updates.
2.  **Password Security**: Manually hashing and updating the password in the `credential` provider account (`update-user.ts`) is risky. If Better Auth changes its hashing algorithm or schema, this code breaks.
3.  **Role Management**: The 2-step create process (Sign Up -> Update Role) is an artifact of the `input: false` security constraint.

### Recommended Pattern: "Admin-Only Management Plugin"
Instead of manual Prisma calls, a more consistent approach would be to fully leverage Better Auth's administrative capabilities if available, or encapsulate the logic to avoid direct DB writes to auth tables.

**Option A: The "Admin Action" Pattern (Recommended for Flexibility)**
Keep `input: false` for security, but formalize the "Admin overrides" in a dedicated service function rather than raw Prisma calls in actions.

1.  **Create User**:
    - Continue using `auth.api.signUpEmail`.
    - Keep dynamic Prisma update for roles, but strictly typed.
    - *Why?* Better Auth doesn't natively support "Admin creating User" with custom fields easily without plugins.

2.  **Update User / Password**:
    - **Change**: Avoid `prisma.account.update`. Use Better Auth's Admin API or a server-side "Change Password" function provided by the library if available.
    - If Better Auth exposes a `setPassword` helper server-side, use that. If not, the `hashPassword` import is acceptable **only if** it remains the official utility from the library.

**Option B: Better Auth "Admin" Plugins**
Check if Better Auth has an `admin` plugin. Many auth libraries offer a plugin specifically for user management (CRUD) by an admin, which exposes methods like `auth.api.admin.createUser` that bypass `input: false` checks.

### Summary
Your current pattern is **functional and secure** because:
1.  `input: false` protects the public API.
2.  Server Actions enforce `validateAdmin` before touching the DB.

**Refactoring Advice:**
- **Don't rewrite** immediately if it works. The hybrid approach is often necessary when wrapping a "User-centric" auth library for "Admin" tasks.
- **Risk**: The main risk is `update-user.ts` manually touching the `account` table.
    - *Improvement*: Look for `auth.api.updateUser` server-side method that accepts a new password, or ensure `hashPassword` is stable.

### Documentation for `/docs`
(This text can be placed in `docs/architecture/user-management.md`)

```markdown
# User Management Architecture

## Security Model
- **Roles & Positions**: Defined in the schema but restricted via `input: false` in generic Auth API calls.
- **Write Access**: Only `Admin` users can modify roles/positions via dedicated Server Actions.

## Implementation Patterns

### Creating Users (Admin)
We use a two-step process to ensure security while allowing administrative overrides:
1.  **Sign Up**: `auth.api.signUpEmail` creates the base user identity.
2.  **Privilege Escalation**: A protected Prisma update immediately assigns `role` and `position`.

### Updating Users (Admin)
- **Data**: Direct Prisma updates for non-auth fields.
- **Passwords**: We use `better-auth/crypto`'s `hashPassword` to manually update the credential record.
    - *Note*: This is a lower-level operation and should be monitored for compatibility with future Better Auth versions.

### Self-Service (Profile)
- Users update their own data via `authClient` components, ensuring they can only modify their allowed fields (Name, Password) without touching protected fields (Role).

---

## Security Strategy: `input: false` vs `input: true`

Analysis of whether to keep `additionalFields` as `input: false` or enable them with server-side protection.

### Option A: Keep `input: false` (Current Strategy)
The library is told to ignore these fields in standard API/Client calls.

**Pros:**
- **Declarative Security:** Impossible to escalate privileges via client-side injection. Better Auth discards these fields before they reach the DB layer.
- **Low Maintenance:** No need for complex `before:update` hooks or middleware to validate field-level access within the auth library's lifecycle.
- **Clear Logic:** Separation between "Self-Service" (Client API) and "Admin-Only" (Direct DB/Server Actions).

**Cons:**
- **Development Friction:** Requires a 2-step process (`signUp` -> `prisma.update`).
- **Hybrid Code:** Mixes library API calls with direct Prisma manipulation.

### Option B: Change to `input: true` + Access Hooks
Enable the fields in the API but intercept calls to validate permissions.

**Pros:**
- **Atomicity:** Can create/update user and roles in a single library call.
- **Library Purity:** Bypasses the need for direct Prisma calls for common auth-related fields.

**Cons:**
- **Higher Attack Surface:** If a hook is misconfigured or a new endpoint is added without the protection, privilege escalation is trivial.
- **Logical Complexity:** Requires maintainable rules to distinguish between "User profile update" (block role) and "Admin management update" (allow role).

### Recommendation
**Maintain `input: false`.**

The "inconvenience" of the 2-step process is a minor trade-off for the **absolute guarantee** that no user can manipulate their own permissions through standard profile update flows or network request tampering. The security is enforced at the structural level (Schema) and the access level (Server Actions + `validateAdmin`).
