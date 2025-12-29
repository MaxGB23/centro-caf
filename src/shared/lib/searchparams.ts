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

// ========================================
// TYPESCRIPT TYPES
// ========================================

export type DashboardParams = z.infer<typeof dashboardParamsSchema>;
export type ClientDetailParams = z.infer<typeof clientDetailParamsSchema>;

// ========================================
// VALIDATION UTILITIES
// ========================================

/**
 * Validates dashboard search params with Zod
 * 
 * Server-side validation to prevent invalid params from reaching DB queries.
 * Falls back to defaults on validation failure and logs errors in dev mode.
 * 
 * @param searchParams - Raw searchParams from Next.js page props
 * @returns Validated and sanitized params with guaranteed defaults
 */
export function validateDashboardParams(
  searchParams: { [key: string]: string | string[] | undefined }
): DashboardParams {
  // Convert URLSearchParams-like object to plain object
  const rawParams = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ])
  );

  const result = dashboardParamsSchema.safeParse(rawParams);

  if (!result.success) {
    // Log validation errors in development
    if (process.env.NODE_ENV === 'development') {
      console.warn('[validateDashboardParams] Invalid params:', {
        raw: rawParams,
        errors: result.error.flatten(),
      });
    }

    // Return defaults on validation failure
    return dashboardParamsSchema.parse({});
  }

  return result.data;
}

/**
 * Validates client detail search params with Zod
 * 
 * Server-side validation to prevent invalid params from reaching DB queries.
 * Falls back to defaults on validation failure and logs errors in dev mode.
 * 
 * @param searchParams - Raw searchParams from Next.js page props
 * @returns Validated and sanitized params with guaranteed defaults
 */
export function validateClientDetailParams(
  searchParams: { [key: string]: string | string[] | undefined }
): ClientDetailParams {
  // Convert URLSearchParams-like object to plain object
  const rawParams = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ])
  );

  const result = clientDetailParamsSchema.safeParse(rawParams);

  if (!result.success) {
    // Log validation errors in development
    if (process.env.NODE_ENV === 'development') {
      console.warn('[validateClientDetailParams] Invalid params:', {
        raw: rawParams,
        errors: result.error.flatten(),
      });
    }

    // Return defaults on validation failure
    return clientDetailParamsSchema.parse({});
  }

  return result.data;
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
