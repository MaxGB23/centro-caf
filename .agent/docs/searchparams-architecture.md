# Search Params Validation Architecture

## Overview

This document describes the architecture for strict URL search parameter validation using **Zod** for validation and **NUQS** for client-side URL state synchronization.

---

## Architecture Principles

### 1. Separation of Concerns

**Zod (Validation)**
- ✅ Server-side validation of URL params
- ✅ Client-side validation (if needed)
- ✅ Type-safe schemas with TypeScript inference
- ✅ Strict enum/literal validation
- ✅ Fallback to defaults on validation failure

**NUQS (URL State Sync)**
- ✅ Client-side URL state synchronization
- ✅ React state ↔ URL sync via `useQueryStates()`
- ❌ NOT used for validation (Zod handles this)

### 2. Free-Tier Optimization

**Problem:**
Invalid URL params could trigger unnecessary DB queries, wasting free-tier resources.

**Solution:**
Validate params with Zod BEFORE calling DB queries. Invalid params fall back to defaults without hitting the database.

**Example:**
```typescript
// ❌ Before (NUQS only)
const { page } = dashboardCache.parse(params); // page could be -1, 0, "abc"
const data = await getDashboardClientsBase({ page }); // DB query with invalid page

// ✅ After (Zod validation)
const { page } = validateDashboardParams(params); // page is guaranteed >= 1
const data = await getDashboardClientsBase({ page }); // DB query with valid page
```

### 3. Type Safety

All validated params are fully typed with TypeScript:

```typescript
import type { DashboardParams, ClientDetailParams } from "@/shared/lib/searchparams";

// DashboardParams = {
//   page: number;
//   pageSize: number;
//   search: string;
//   status: "all" | "Activo" | "Inactivo";
// }

// ClientDetailParams = {
//   tab: "info" | "packages" | "history";
// }
```

---

## File Structure

```
src/shared/lib/searchparams.ts
├── Zod Schemas
│   ├── dashboardParamsSchema
│   └── clientDetailParamsSchema
├── TypeScript Types
│   ├── DashboardParams
│   └── ClientDetailParams
├── Validation Functions
│   ├── validateDashboardParams()
│   └── validateClientDetailParams()
└── NUQS Configuration (Client-Side Only)
    ├── dashboardSearchParams
    ├── clientDetailSearchParams
    ├── dashboardCache (deprecated)
    └── clientDetailCache (deprecated)
```

---

## Zod Schemas

### Dashboard Params Schema

```typescript
export const dashboardParamsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().default(6),
  search: z.string().trim().default(''),
  status: z.enum(['all', 'Activo', 'Inactivo']).default('all'),
});
```

**Validation Rules:**
- `page`: Must be a positive integer (>= 1). Defaults to 1.
- `pageSize`: Must be a positive integer (>= 1). Defaults to 6.
- `search`: String, trimmed of whitespace. Defaults to empty string.
- `status`: Must be one of `'all'`, `'Activo'`, or `'Inactivo'`. Defaults to `'all'`.

**Coercion:**
- `z.coerce.number()` converts string inputs to numbers (e.g., `"2"` → `2`)
- `.int()` ensures integers (e.g., `2.5` → `2`)
- `.positive()` ensures > 0

---

### Client Detail Params Schema

```typescript
export const clientDetailParamsSchema = z.object({
  tab: z.enum(['info', 'packages', 'history']).default('info'),
});
```

**Validation Rules:**
- `tab`: Must be one of `'info'`, `'packages'`, or `'history'`. Defaults to `'info'`.

---

## Validation Functions

### validateDashboardParams()

**Purpose:**
Validates dashboard search params on the server before DB queries.

**Signature:**
```typescript
function validateDashboardParams(
  searchParams: { [key: string]: string | string[] | undefined }
): DashboardParams
```

**Behavior:**
1. Converts `searchParams` to plain object (handles array values)
2. Runs `dashboardParamsSchema.safeParse()`
3. If validation succeeds → returns validated data
4. If validation fails:
   - Logs warning in dev mode (with errors)
   - Returns defaults (page=1, pageSize=6, search='', status='all')

**Example:**
```typescript
// Server Component
export default async function Page({ searchParams }: { searchParams: Promise<...> }) {
  const params = await searchParams;
  const { page, pageSize, search, status } = validateDashboardParams(params);
  
  // page, pageSize, search, status are guaranteed to be valid
  const data = await getDashboardClientsBase({ page, pageSize, search, status });
}
```

---

### validateClientDetailParams()

**Purpose:**
Validates client detail tab param on the server before fetching tab-specific data.

**Signature:**
```typescript
function validateClientDetailParams(
  searchParams: { [key: string]: string | string[] | undefined }
): ClientDetailParams
```

**Behavior:**
1. Converts `searchParams` to plain object
2. Runs `clientDetailParamsSchema.safeParse()`
3. If validation succeeds → returns validated data
4. If validation fails:
   - Logs warning in dev mode
   - Returns default (tab='info')

**Example:**
```typescript
// Server Component
export default async function Page({ searchParams }: { searchParams: Promise<...> }) {
  const { tab } = validateClientDetailParams(await searchParams);
  
  // tab is guaranteed to be 'info' | 'packages' | 'history'
  if (tab === 'packages') {
    const packages = await getClientPackages(id);
  }
}
```

---

## NUQS Configuration (Client-Side Only)

### dashboardSearchParams

**Purpose:**
Client-side URL state synchronization for dashboard filters.

**Usage:**
```typescript
// Client Component
'use client';
import { useQueryStates } from 'nuqs';
import { dashboardSearchParams } from '@/shared/lib/searchparams';

export function SearchFilter() {
  const [queryParams, setQueryParams] = useQueryStates(dashboardSearchParams, {
    shallow: false,
  });

  const handleStatusChange = (status: string) => {
    setQueryParams({ status }); // Updates URL and triggers re-render
  };
}
```

**⚠️ Important:**
- NUQS is ONLY for client-side URL sync
- DO NOT use for validation (use Zod instead)
- Server Components should use `validateDashboardParams()`

---

### clientDetailSearchParams

**Purpose:**
Client-side URL state synchronization for tab navigation.

**Usage:**
```typescript
// Client Component
'use client';
import { useQueryStates } from 'nuqs';
import { clientDetailSearchParams } from '@/shared/lib/searchparams';

export function ClientDetailView() {
  const [{ tab }, setQueryParams] = useQueryStates(clientDetailSearchParams, {
    shallow: false,
  });

  const handleTabChange = (newTab: string) => {
    setQueryParams({ tab: newTab }); // Updates URL and triggers re-render
  };
}
```

---

## Data Flow

### Server-Side (Validation)

```
URL Params
  ↓
Next.js searchParams prop
  ↓
validateDashboardParams() / validateClientDetailParams()
  ↓
Zod safeParse()
  ↓
Valid? → Return validated data
Invalid? → Log warning (dev) + Return defaults
  ↓
DB Query (with valid params only)
  ↓
Render UI
```

### Client-Side (URL Sync)

```
User Interaction (e.g., filter change)
  ↓
setQueryParams({ status: 'Activo' })
  ↓
NUQS updates URL
  ↓
Next.js re-renders Server Component
  ↓
Server validates params with Zod
  ↓
DB Query (with valid params)
  ↓
Render UI
```

---

## Error Handling

### Development Mode

**Invalid Params:**
```typescript
// URL: /dashboard?page=-1&status=Invalid

// Console Output:
[validateDashboardParams] Invalid params: {
  raw: { page: "-1", status: "Invalid" },
  errors: {
    fieldErrors: {
      page: ["Number must be greater than 0"],
      status: ["Invalid enum value. Expected 'all' | 'Activo' | 'Inactivo', received 'Invalid'"]
    }
  }
}

// Returned Data:
{ page: 1, pageSize: 6, search: "", status: "all" }
```

### Production Mode

**Invalid Params:**
```typescript
// URL: /dashboard?page=-1&status=Invalid

// Console Output:
// (none - silent fallback)

// Returned Data:
{ page: 1, pageSize: 6, search: "", status: "all" }
```

---

## Security Considerations

### SQL Injection

**Scenario:**
```
URL: /dashboard?search='; DROP TABLE clients; --
```

**Protection:**
1. Zod validates and trims the string
2. Prisma uses parameterized queries (not string concatenation)
3. No SQL injection possible

**Result:**
```typescript
{ search: "'; DROP TABLE clients; --" } // Treated as literal search string
```

---

### XSS (Cross-Site Scripting)

**Scenario:**
```
URL: /dashboard?search=<script>alert('xss')</script>
```

**Protection:**
1. Zod validates the string
2. React auto-escapes all rendered strings
3. No script execution

**Result:**
```typescript
{ search: "<script>alert('xss')</script>" } // Escaped in UI
```

---

### Enum Injection

**Scenario:**
```
URL: /dashboard?status=Activo'; DROP TABLE clients; --
```

**Protection:**
1. Zod enum validation rejects invalid values
2. Falls back to default ('all')
3. No DB query with invalid status

**Result:**
```typescript
{ status: "all" } // Invalid enum rejected
```

---

## Performance Optimization

### Free-Tier Friendly

**Before (NUQS only):**
```typescript
// Invalid params could trigger DB queries
const { page } = dashboardCache.parse(params); // page = -1
const data = await getDashboardClientsBase({ page: -1 }); // ❌ DB query with invalid page
```

**After (Zod validation):**
```typescript
// Invalid params are caught BEFORE DB queries
const { page } = validateDashboardParams(params); // page = 1 (default)
const data = await getDashboardClientsBase({ page: 1 }); // ✅ DB query with valid page
```

**Benefits:**
- ✅ No wasted DB queries
- ✅ No retry/fallback queries
- ✅ Optimized for free-tier limits

---

### Minimal Requests

**Tab Validation:**
```typescript
// URL: /dashboard/cliente/123?tab=invalid

// Before (no validation):
const { tab } = clientDetailCache.parse(params); // tab = "invalid"
if (tab === "packages") { /* fetch packages */ }
else if (tab === "history") { /* fetch history */ }
// ❌ Could fetch wrong data or crash

// After (Zod validation):
const { tab } = validateClientDetailParams(params); // tab = "info" (default)
if (tab === "packages") { /* fetch packages */ }
else if (tab === "history") { /* fetch history */ }
// ✅ Only fetches info data (correct fallback)
```

---

## Migration Guide

### Step 1: Update Server Components

**Before:**
```typescript
import { dashboardCache } from "@/shared/lib/searchparams";

const { page, status } = dashboardCache.parse(params);
```

**After:**
```typescript
import { validateDashboardParams } from "@/shared/lib/searchparams";

const { page, status } = validateDashboardParams(params);
```

---

### Step 2: Keep Client Components Unchanged

**Client Components (no changes needed):**
```typescript
import { useQueryStates } from 'nuqs';
import { dashboardSearchParams } from '@/shared/lib/searchparams';

const [queryParams, setQueryParams] = useQueryStates(dashboardSearchParams);
```

---

### Step 3: Remove Deprecated Caches (Future)

Once all server components are migrated:
```typescript
// Remove these exports:
export const dashboardCache = createSearchParamsCache(dashboardSearchParams);
export const clientDetailCache = createSearchParamsCache(clientDetailSearchParams);
```

---

## Future Enhancements

### 1. Add More Schemas

As new pages are added, create new Zod schemas:

```typescript
export const packageDetailParamsSchema = z.object({
  view: z.enum(['details', 'sessions', 'payments']).default('details'),
  sessionPage: z.coerce.number().int().positive().default(1),
});

export function validatePackageDetailParams(searchParams: ...) {
  // ...
}
```

---

### 2. Add Unit Tests

```typescript
import { describe, it, expect } from 'vitest';
import { validateDashboardParams } from './searchparams';

describe('validateDashboardParams', () => {
  it('should validate valid params', () => {
    const result = validateDashboardParams({ page: '2', status: 'Activo' });
    expect(result).toEqual({ page: 2, pageSize: 6, search: '', status: 'Activo' });
  });

  it('should fall back to defaults for invalid page', () => {
    const result = validateDashboardParams({ page: '-1' });
    expect(result.page).toBe(1);
  });

  it('should fall back to defaults for invalid status', () => {
    const result = validateDashboardParams({ status: 'Invalid' });
    expect(result.status).toBe('all');
  });
});
```

---

### 3. Add Client-Side Validation (Optional)

For immediate feedback before server validation:

```typescript
'use client';
import { dashboardParamsSchema } from '@/shared/lib/searchparams';

export function SearchFilter() {
  const handleSubmit = (formData: FormData) => {
    const rawParams = Object.fromEntries(formData);
    const result = dashboardParamsSchema.safeParse(rawParams);
    
    if (!result.success) {
      // Show validation errors in UI
      toast.error('Invalid search parameters');
      return;
    }
    
    // Submit valid params
    setQueryParams(result.data);
  };
}
```

---

## Summary

### Key Benefits

✅ **Type Safety**: Full TypeScript inference for all params  
✅ **Security**: Strict validation prevents injection attacks  
✅ **Performance**: Invalid params don't trigger DB queries  
✅ **Developer Experience**: Clear error messages in dev mode  
✅ **Free-Tier Optimized**: Minimal requests, no wasted queries  
✅ **Maintainable**: Single source of truth for validation  
✅ **Scalable**: Easy to add new schemas for new pages  

### Best Practices

1. ✅ Always use Zod validation in Server Components
2. ✅ Use NUQS only for client-side URL sync
3. ✅ Add comprehensive validation for all searchParams
4. ✅ Log errors in dev mode for debugging
5. ✅ Fall back to safe defaults on validation failure
6. ✅ Document all schemas with JSDoc comments

---

## References

- [Zod Documentation](https://zod.dev)
- [NUQS Documentation](https://nuqs.47ng.com)
- [Next.js searchParams](https://nextjs.org/docs/app/api-reference/file-conventions/page#searchparams-optional)
