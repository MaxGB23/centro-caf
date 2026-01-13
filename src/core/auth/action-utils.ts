/**
 * Action Wrappers for Server Actions
 * 
 * Use these wrappers when you need user context (user.id, user.role, user.position) in business logic:
 * - Audit trails (createdBy, updatedBy)
 * - Self-service validations (e.g., "can't delete own account")
 * - Department/user filtering
 * - Ownership validations (e.g., "only creator can edit")
 * 
 * DO NOT use if you only need permission checks without user context.
 * For simple validation, use validateSession/validateAdmin/validateEditorOrAdmin directly.
 * 
 * @see .agent\rules\security.md
 */
import { validateSession, validateAdmin, type AuthContext, validateEditorOrAdmin } from "./guards";

export async function authenticatedAction<T>(
  action: (ctx: AuthContext) => Promise<T>
) {
  const ctx = await validateSession();
  return action(ctx);
}

export async function adminAction<T>(
  action: (ctx: AuthContext) => Promise<T>
) {
  const ctx = await validateAdmin(); 
  return action(ctx);
}

export async function editorOrAdminAction<T>(
  action: (ctx: AuthContext) => Promise<T>
) {
  const ctx = await validateEditorOrAdmin(); // Ya lanza error si falla
  return action(ctx);
}

// Tip opcional: evitar return implícito accidental
// const result = await action(ctx);
// return result;
