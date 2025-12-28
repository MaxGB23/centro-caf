import {
  createSearchParamsCache,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from 'nuqs/server';

/**
 * Shared search params configuration for robust URL handling.
 * Uses native NUQS parsers for maximum compatibility with Server Components.
 */

export const dashboardSearchParams = {
  // Page number: default 1
  page: parseAsInteger.withDefault(1),
  // Page size: default 6 (matching user preference)
  pageSize: parseAsInteger.withDefault(6),
  // Search term: default empty string
  search: parseAsString.withDefault(''),
  // Status: strictly validated against allowed enums
  status: parseAsStringLiteral(['all', 'Activo', 'Inactivo']).withDefault('all'),
};

export const clientDetailSearchParams = {
  // Navigation tabs: strictly validated against enums
  tab: parseAsStringLiteral(['info', 'packages', 'history']).withDefault('info'),
};

// Caches for Server Component usage
export const dashboardCache = createSearchParamsCache(dashboardSearchParams);
export const clientDetailCache = createSearchParamsCache(clientDetailSearchParams);
