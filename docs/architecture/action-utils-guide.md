# Guía de Uso: Action Utils

## Cuándo Usar `action-utils`

Los wrappers `authenticatedAction` y `adminAction` están en `src/core/auth/action-utils.ts`.

### ✅ Usa `action-utils` cuando:

1. **Necesitas el contexto del usuario en la lógica de negocio**
   ```typescript
   // Ejemplo: Prevenir auto-eliminación
   export async function deleteUser(id: string) {
     return adminAction(async ({ user }) => {
       if (user.id === id) throw new Error("No puedes eliminarte");
       await prisma.user.delete({ where: { id } });
     });
   }
   ```

2. **Implementas audit trails o tracking**
   ```typescript
   export async function updatePackage(id: string, data: PackageData) {
     return adminAction(async ({ user }) => {
       await prisma.package.update({
         where: { id },
         data: {
           ...data,
           updatedBy: user.id,  // ← Tracking
           updatedAt: new Date(),
         }
       });
     });
   }
   ```

3. **Filtras datos por departamento/rol del usuario**
   ```typescript
   export async function getMyClients() {
     return authenticatedAction(async ({ user }) => {
       return prisma.client.findMany({
         where: { assignedTo: user.id }  // ← Filtrado por usuario
       });
     });
   }
   ```

4. **Validas permisos basados en propiedad**
   ```typescript
   export async function editComment(id: string, content: string) {
     return authenticatedAction(async ({ user }) => {
       const comment = await prisma.comment.findUnique({ where: { id } });
       if (comment.authorId !== user.id) {
         throw new ForbiddenError("Solo el autor puede editar");
       }
       // ...
     });
   }
   ```

---

### ❌ NO uses `action-utils` cuando:

1. **Solo necesitas validar permisos (sin usar user.id)**
   ```typescript
   // ✅ Correcto - Solo validación de rol
   export async function createPayment(data: PaymentData) {
     await validateEditorOrAdmin();
     await prisma.payment.create({ data });
   }
   
   // ❌ Innecesario - No usas el contexto
   export async function createPayment(data: PaymentData) {
     return authenticatedAction(async () => {  // ← No usas { user }
       await prisma.payment.create({ data });
     });
   }
   ```

2. **Estás en un Server Component (Page/Layout)**
   ```typescript
   // ✅ Correcto - Pages usan requireSession
   export default async function ProfilePage() {
     const { user } = await requireSession();
     return <ProfileInfo user={user} />;
   }
   
   // ❌ Incorrecto - action-utils es solo para Server Actions
   export default async function ProfilePage() {
     return authenticatedAction(async ({ user }) => { // ← NO FUNCIONA
       return <ProfileInfo user={user} />;
     });
   }
   ```

---

## Diferencia: Guards vs Action Utils

| Contexto | Herramienta | Comportamiento en Fallo |
|:---------|:------------|:------------------------|
| **Page/Layout** | `requireSession()` | Redirect a `/login` |
| **Page/Layout Admin** | `requireAdmin()` | Redirect a `/dashboard` |
| **Server Action** | `validateSession()` | Throw `UnauthorizedError` |
| **Server Action Admin** | `validateAdmin()` | Throw `ForbiddenError` |
| **Server Action + Context** | `authenticatedAction()` | Throw + Provee `{ user, session }` |
| **Server Action Admin + Context** | `adminAction()` | Throw + Provee `{ user, session }` |

---

## Árbol de Decisión

```
¿Es una Server Action?
├─ NO → Usa requireSession() / requireAdmin()
└─ SÍ → ¿Necesitas user.id o user.role en la lógica?
         ├─ NO → Usa validateSession() / validateAdmin()
         └─ SÍ → Usa authenticatedAction() / adminAction()
```

---

## Ejemplos Reales del Proyecto

### ✅ Usando `adminAction` (User Management)
```typescript
// src/modules/users/actions/delete-user.ts
export async function deleteUser(id: string) {
  return adminAction(async ({ user }) => {
    if (user.id === id) {
      throw new Error("No puedes eliminar tu propia cuenta");
    }
    await prisma.user.delete({ where: { id } });
  });
}
```

### ✅ Usando `validateEditorOrAdmin` (Payments)
```typescript
// src/modules/payments/actions/create-payment.ts
export async function createPayment(data: PaymentData) {
  await validateEditorOrAdmin();  // Solo validación, no usa user.id
  await prisma.payment.create({ data });
}
```

### ✅ Usando `requireSession` (Pages)
```typescript
// src/app/(dashboard)/dashboard/perfil/page.tsx
export default async function ProfilePage() {
  const { user } = await requireSession();  // Redirect si falla
  return <ProfileInfo user={user} />;
}
```

---

## Cuándo Refactorizar

Considera migrar a `action-utils` cuando implementes:
- ✅ Audit trails (`createdBy`, `updatedBy`, `deletedBy`)
- ✅ Logging de acciones administrativas
- ✅ Filtrado por departamento/usuario
- ✅ Validaciones de propiedad ("solo el creador puede editar")

**No refactorices** solo por consistencia visual. Hazlo cuando realmente necesites el contexto del usuario.
