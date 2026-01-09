# RBAC System Implementation

## Goal Description
Implement Role-Based Access Control (RBAC) to separate responsibilities between Admin, Editor, and Viewer. This includes creating a dedicated Users management section for Admins, a personal Profile page for all users, and restricting access to administrative functions.

## User Review Required
> [!IMPORTANT]
> **Registration Flow**: The "Empleados" section will be replaced by "Usuarios". The existing `/dashboard/registro` route will be kept but linked from the "Usuarios" page as "Registrar Usuario".

> [!WARNING]
> **Profile Image**: The `image` field in the Profile page will be implemented as a non-functional visual input for now, as requested.

## Proposed Changes

### 1. Sidebar & Navigation
#### [src/shared/components/layout/app-sidebar.tsx](file:///m:/dashboard%20shadcn/Centro-CAF-Acambaro/src/shared/components/layout/app-sidebar.tsx)
- **Logic**: Conditionally render the "Usuarios" (formerly "Empleados") link.
- **Change**: Rename "Empleados" to "Usuarios".
- **Condition**: Only show if `user.role === 'Admin'`.

#### [src/shared/components/layout/nav-user.tsx](file:///m:/dashboard%20shadcn/Centro-CAF-Acambaro/src/shared/components/layout/nav-user.tsx)
- **Change**: Wrap the "Perfil" menu item in a `Link` pointing to `/dashboard/perfil`.

### 2. Users Module (Admin CRUD)
#### `src/modules/users/queries/get-users.ts` [NEW]
- **Function**: `getUsers()`
- **Logic**: Fetch all users from Prisma.
- **Security**: Validate [requireAdmin()](file:///m:/dashboard%20shadcn/Centro-CAF-Acambaro/src/core/auth/guards.ts#45-58).

#### `src/modules/users/actions/delete-user.ts` [NEW]
- **Function**: `deleteUserAction(userId)`
- **Logic**: Delete user by ID.
- **Security**: Validate [validateAdmin()](file:///m:/dashboard%20shadcn/Centro-CAF-Acambaro/src/core/auth/guards.ts#93-106).

#### `src/modules/users/components/users-table.tsx` [NEW]
- **UI**: DataTable displaying Name, Email, Role, Position.
- **Actions**: Edit (Link to detail/edit), Delete (Dialog + Action).

#### `src/app/(dashboard)/dashboard/usuarios/page.tsx` [NEW]
- **Guard**: `await requireAdmin()`.
- **Content**: Header with "Registrar usuario" button (Link to `/dashboard/registro`) + `UsersTable`.

### 3. User Registration
#### [src/app/(dashboard)/dashboard/registro/register-form.tsx](file:///m:/dashboard%20shadcn/Centro-CAF-Acambaro/src/app/%28dashboard%29/dashboard/registro/register-form.tsx)
- **Fields**: Add `Select` inputs for:
    - [Role](file:///m:/dashboard%20shadcn/Centro-CAF-Acambaro/src/core/auth/auth.ts#36-37): Admin, Editor, Viewer.
    - `Position`: Fisioterapeuta, Secretaria, Secretario, Otro.
- **Logic**: Pass these fields to the `signUp` function (Better Auth client).

### 4. Profile Page
#### `src/app/(dashboard)/dashboard/perfil/page.tsx` [NEW]
- **Guard**: `await requireSession()`.
- **Content**: `ProfileForm`.

#### `src/modules/users/components/profile-form.tsx` [NEW]
- **Props**: `user`.
- **Fields**:
    - Name, Email (Editable).
    - Role, Position (Read-only/Disabled).
    - Image (Visual placeholder).
- **Action**: Call `updateProfileAction`.

#### `src/modules/users/actions/update-profile.ts` [NEW]
- **Function**: `updateProfileAction(data)`
- **Logic**: Update `name`, `email` of the *current* session user.
- **Security**: [validateSession()](file:///m:/dashboard%20shadcn/Centro-CAF-Acambaro/src/core/auth/guards.ts#79-92). Ensure user can only update themselves.

## Verification Plan

### Manual Verification
1.  **Admin Flow**:
    - Log in as Admin.
    - Verify "Usuarios" link exists in Sidebar.
    - Go to `/dashboard/usuarios`. Verify table loads.
    - Click "Registrar usuario". Create a new user with Role=Editor. Verify success.
    - Go to `/dashboard/perfil`. Update name. Verify persistence.
2.  **Editor/Viewer Flow**:
    - Log in as Editor/Viewer.
    - Verify "Usuarios" link is **absent**.
    - Try navigating to `/dashboard/usuarios`. Verify redirect to Dashboard.
    - Go to `/dashboard/perfil`. Verify Role/Position are disabled. Update name. Verify success.
    - Try navigating to `/dashboard/registro`. Verify redirect (via existing guard).
