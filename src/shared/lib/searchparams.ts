import {
  createSearchParamsCache,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from 'nuqs/server';
import { z } from 'zod';

/**
 * ========================================
 * SEARCH PARAMS VALIDATION WITH ZOD
 * ========================================
 * 
 * Architecture:
 * - **Zod**: Strict validation of URL params (server + client)
 * - **NUQS**: URL state synchronization (client-side only via useQueryStates)
 * 
 * Benefits:
 * - Prevents invalid params from triggering DB requests (free-tier optimized)
 * - Type-safe with comprehensive TypeScript inference
 * - Consistent defaults and validation across server/client
 * - Dev-friendly error logging for debugging
 * 
 * Usage:
 * - Server Components: Use validateDashboardParams() or validateClientDetailParams()
 * - Client Components: Use useQueryStates(dashboardSearchParams) for URL sync
 */

// ========================================
// ZOD SCHEMAS
// ========================================

/**
 * Dashboard Search Params Schema
 * 
 * Validates:
 * - page: positive integer, default 1
 * - pageSize: positive integer, default 6
 * - search: trimmed string, default ''
 * - status: enum ['all', 'Activo', 'Inactivo'], default 'all'
 * 
 * Restrictions:
 * - page must be >= 1
 * - pageSize must be >= 1
 * - status must be one of the allowed values
 */
export const dashboardParamsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().default(6),
  search: z.string().trim().default(''),
  status: z.enum(['all', 'Activo', 'Inactivo']).default('all'),
});

/**
 * Client Detail Search Params Schema
 * 
 * Validates:
 * - tab: enum ['info', 'packages', 'history'], default 'info'
 * 
 * Restrictions:
 * - tab must be one of the allowed values
 */
export const clientDetailParamsSchema = z.object({
  tab: z.enum(['info', 'packages', 'history']).default('info'),
});

/**
 * Users Search Params Schema
 */
export const usersParamsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().default(10),
  search: z.string().trim().default(''),
  role: z.enum(['all', 'Admin', 'Editor', 'Viewer']).default('all'),
});

// ========================================
// TYPESCRIPT TYPES
// ========================================

export type DashboardParams = z.infer<typeof dashboardParamsSchema>;
export type ClientDetailParams = z.infer<typeof clientDetailParamsSchema>;
export type UsersParams = z.infer<typeof usersParamsSchema>;

// ========================================
// VALIDATION UTILITIES
// ========================================

/**
 * Generic search params validator
 * 
 * Reusable helper that validates URL params with any Zod schema.
 * Handles param conversion, validation, error logging, and fallback to defaults.
 * 
 * @param searchParams - Raw searchParams from Next.js page props
 * @param schema - Zod schema to validate against
 * @param schemaName - Name of schema for logging (e.g., 'dashboardParams')
 * @returns Validated and sanitized params with guaranteed defaults
 */
function validateSearchParams<T extends z.ZodTypeAny>(
  searchParams: { [key: string]: string | string[] | undefined },
  schema: T,
  schemaName: string
): z.infer<T> {
  // Convert URLSearchParams-like object to plain object
  // Handle array values by taking the first element
  const rawParams = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ])
  );

  const result = schema.safeParse(rawParams);

  if (!result.success) {
    // Log validation errors in development for debugging
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[validate${schemaName}] Invalid params:`, {
        raw: rawParams,
        errors: result.error.flatten(),
      });
    }

    // Return defaults on validation failure (safe fallback)
    return schema.parse({});
  }

  return result.data;
}

/**
 * Validates dashboard search params with Zod
 * 
 * Server-side validation to prevent invalid params from reaching DB queries.
 * Falls back to defaults on validation failure and logs errors in dev mode.
 * 
 * @param searchParams - Raw searchParams from Next.js page props
 * @returns Validated and sanitized params with guaranteed defaults
 * 
 * @example
 * ```typescript
 * const params = await searchParams;
 * const { page, status } = validateDashboardParams(params);
 * // page and status are guaranteed to be valid
 * ```
 */
export function validateDashboardParams(
  searchParams: { [key: string]: string | string[] | undefined }
): DashboardParams {
  return validateSearchParams(
    searchParams,
    dashboardParamsSchema,
    'DashboardParams'
  );
}

/**
 * Validates client detail search params with Zod
 * 
 * Server-side validation to prevent invalid params from reaching DB queries.
 * Falls back to defaults on validation failure and logs errors in dev mode.
 * 
 * @param searchParams - Raw searchParams from Next.js page props
 * @returns Validated and sanitized params with guaranteed defaults
 * 
 * @example
 * ```typescript
 * const params = await searchParams;
 * const { tab } = validateClientDetailParams(params);
 * // tab is guaranteed to be 'info' | 'packages' | 'history'
 * ```
 */
export function validateClientDetailParams(
  searchParams: { [key: string]: string | string[] | undefined }
): ClientDetailParams {
  return validateSearchParams(
    searchParams,
    clientDetailParamsSchema,
    'ClientDetailParams'
  );
}

/**
 * Validates users search params with Zod
 */
export function validateUsersParams(
  searchParams: { [key: string]: string | string[] | undefined }
): UsersParams {
  return validateSearchParams(
    searchParams,
    usersParamsSchema,
    'UsersParams'
  );
}

// ========================================
// NUQS CONFIGURATION (CLIENT-SIDE ONLY)
// ========================================

/**
 * NUQS parsers for client-side URL state synchronization
 * 
 * ⚠️ IMPORTANT: These are ONLY for useQueryStates() in Client Components
 * DO NOT use for validation - use Zod schemas instead
 * 
 * Purpose: Sync URL state with React state in client components
 */
export const dashboardSearchParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(6),
  search: parseAsString.withDefault(''),
  status: parseAsStringLiteral(['all', 'Activo', 'Inactivo']).withDefault('all'),
};

export const clientDetailSearchParams = {
  tab: parseAsStringLiteral(['info', 'packages', 'history']).withDefault('info'),
};

export const usersSearchParams = {
  page: parseAsInteger.withDefault(1),
  pageSize: parseAsInteger.withDefault(10),
  search: parseAsString.withDefault(''),
  role: parseAsStringLiteral(['all', 'Admin', 'Editor', 'Viewer']).withDefault('all'),
};

// ========================================
// NUQS CACHES (LEGACY - DEPRECATED)
// ========================================

/**
 * @deprecated Use validateDashboardParams() instead for server-side validation
 * 
 * These caches are kept for backward compatibility but should be replaced
 * with Zod validation in server components.
 */
export const dashboardCache = createSearchParamsCache(dashboardSearchParams);
export const clientDetailCache = createSearchParamsCache(clientDetailSearchParams);