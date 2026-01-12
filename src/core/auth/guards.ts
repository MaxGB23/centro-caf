import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, type Session, type User, type Role } from "./auth";
import { ForbiddenError, UnauthorizedError } from "./errors";

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

export type AuthContext = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

/* -------------------------------------------------------------------------- */
/*                          INTERNAL HELPERS (SHARED)                         */
/* -------------------------------------------------------------------------- */

/**
 * Internal helper to fetch session.
 * Does NOT redirect or throw.
 *
 * --------------------------------------------------------------------------
 * 🔒 SECURITY & ARCHITECTURE NOTE:
 * We use React's `cache` function to memoize the session *per request*.
 *
 * 1. ISOLATION (Security):
 *    - `cache` is strictly Request-Scoped.
 *    - It shares NO data between different users or HTTP requests.
 *    - There is ZERO risk of "Session Leak" between User A and User B.
 *
 * 2. PERFORMANCE (Efficiency):
 *    - This allows calling `requireSession()` in Layouts, Pages, and Components freely.
 *    - The Database/Auth check only runs ONCE per page load (deduplication).
 * --------------------------------------------------------------------------
 */
const getSession = cache(async (): Promise<AuthContext | null> => {
  return await auth.api.getSession({
    headers: await headers(),
  });
});

/* -------------------------------------------------------------------------- */
/*                        PAGE GUARDS (REDIRECT-BASED)                        */
/* -------------------------------------------------------------------------- */

/**
 * Ensures a session exists for a Page/Layout.
 * Redirects to /login if missing.
 */
export async function requireSession(): Promise<AuthContext> {
  const ctx = await getSession();
  
  if (!ctx) {
    redirect("/login");
  }
  
  return ctx;
}

/**
 * Ensures user is Admin for a Page/Layout.
 * Redirects to /dashboard if unauthorized.
 */
export async function requireAdmin(): Promise<AuthContext> {
  const ctx = await requireSession();
  
  if (ctx.user.role !== "Admin") {
    redirect("/dashboard");
  }
  
  return ctx;
}

/**
 * Ensures user is Admin or Editor for a Page/Layout.
 * Redirects to /dashboard if unauthorized.
 */
export async function requireEditorOrAdmin(): Promise<AuthContext> {
  const ctx = await requireSession();
  
  const role = ctx.user.role as Role;
  const allowed: Role[] = ["Admin", "Editor"];
  
  if (!allowed.includes(role)) {
    redirect("/dashboard");
  }
  return ctx;
}

/* -------------------------------------------------------------------------- */
/*                       ACTION GUARDS (THROW-BASED)                          */
/* -------------------------------------------------------------------------- */

/**
 * Validates session for Server Actions.
 * Throws UnauthorizedError if missing.
 */
export async function validateSession(): Promise<AuthContext> {
  const ctx = await getSession();
  
  if (!ctx) {
    throw new UnauthorizedError();
  }
  
  return ctx;
}

/**
 * Validates user is Admin for Server Actions.
 * Throws ForbiddenError if unauthorized.
 */
export async function validateAdmin(): Promise<AuthContext> {
  const ctx = await validateSession();
  
  if (ctx.user.role !== "Admin") {
    throw new ForbiddenError();
  }
  
  return ctx;
}

/**
 * Validates user is Admin or Editor for Server Actions.
 * Throws ForbiddenError if unauthorized.
 */
export async function validateEditorOrAdmin(): Promise<AuthContext> {
  const ctx = await validateSession();
  
  const role = ctx.user.role as Role;
  const allowed: Role[] = ["Admin", "Editor"];
  
  if (!allowed.includes(role)) {
    throw new ForbiddenError();
  }
  
  return ctx;
}
