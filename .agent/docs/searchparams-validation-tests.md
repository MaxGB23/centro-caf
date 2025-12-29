# Search Params Validation - Manual Testing Guide

## Overview

This document provides comprehensive manual tests to validate that the Zod-based search params validation is working correctly and preventing invalid URL parameters from breaking the UI or triggering unnecessary DB requests.

## Architecture Summary

### Before (NUQS Only)
- ❌ Limited validation (basic type coercion)
- ❌ No strict enum validation
- ❌ Inconsistent error handling
- ❌ Invalid params could reach DB queries

### After (Zod + NUQS)
- ✅ Strict validation with Zod schemas
- ✅ Type-safe with TypeScript inference
- ✅ Consistent fallback to defaults
- ✅ Dev-friendly error logging
- ✅ Invalid params blocked before DB queries
- ✅ NUQS used only for client-side URL sync

## Test Scenarios

### Dashboard Page Tests

#### Test 1: Valid Parameters
**URL:** `/dashboard?page=2&pageSize=10&search=john&status=Activo`

**Expected:**
- ✅ Page loads successfully
- ✅ Shows page 2 with 10 items
- ✅ Search filter shows "john"
- ✅ Status filter shows "Activo"
- ✅ No console warnings

**Validation:**
```typescript
// All params pass Zod validation
{
  page: 2,        // valid positive integer
  pageSize: 10,   // valid positive integer
  search: "john", // valid string
  status: "Activo" // valid enum value
}
```

---

#### Test 2: Invalid Page (Negative)
**URL:** `/dashboard?page=-1`

**Expected:**
- ✅ Page loads with default page=1
- ✅ Console warning in dev mode:
  ```
  [validateDashboardParams] Invalid params: { raw: { page: "-1" }, errors: {...} }
  ```
- ✅ No DB query with page=-1
- ✅ UI shows first page

**Validation:**
```typescript
// Zod rejects negative page, falls back to default
{ page: 1, pageSize: 6, search: "", status: "all" }
```

---

#### Test 3: Invalid Page (Zero)
**URL:** `/dashboard?page=0`

**Expected:**
- ✅ Page loads with default page=1
- ✅ Console warning in dev mode
- ✅ No DB query with page=0

---

#### Test 4: Invalid Page (Non-numeric)
**URL:** `/dashboard?page=abc`

**Expected:**
- ✅ Page loads with default page=1
- ✅ Console warning in dev mode
- ✅ No DB query with invalid page

---

#### Test 5: Invalid Status (Not in Enum)
**URL:** `/dashboard?status=InvalidStatus`

**Expected:**
- ✅ Page loads with default status="all"
- ✅ Console warning in dev mode:
  ```
  [validateDashboardParams] Invalid params: { 
    raw: { status: "InvalidStatus" },
    errors: { fieldErrors: { status: ["Invalid enum value..."] } }
  }
  ```
- ✅ Status filter shows "all"

**Validation:**
```typescript
// Zod rejects invalid enum, falls back to default
{ page: 1, pageSize: 6, search: "", status: "all" }
```

---

#### Test 6: Multiple Invalid Parameters
**URL:** `/dashboard?page=-5&pageSize=0&status=Hacked&extra=ignored`

**Expected:**
- ✅ Page loads with all defaults
- ✅ Console warning shows all validation errors
- ✅ Extra params are ignored (not in schema)
- ✅ No DB query with invalid params

**Validation:**
```typescript
// All invalid params rejected, defaults applied
{ page: 1, pageSize: 6, search: "", status: "all" }
```

---

#### Test 7: SQL Injection Attempt in Search
**URL:** `/dashboard?search='; DROP TABLE clients; --`

**Expected:**
- ✅ Page loads successfully
- ✅ Search string is trimmed and treated as literal text
- ✅ No SQL injection (Prisma parameterized queries)
- ✅ Search filter shows the malicious string safely

**Validation:**
```typescript
// String is validated and trimmed, but passed safely to Prisma
{ page: 1, pageSize: 6, search: "'; DROP TABLE clients; --", status: "all" }
```

---

#### Test 8: XSS Attempt in Search
**URL:** `/dashboard?search=<script>alert('xss')</script>`

**Expected:**
- ✅ Page loads successfully
- ✅ Script tags are escaped in UI (React auto-escapes)
- ✅ No script execution
- ✅ Search filter shows escaped string

---

### Client Detail Page Tests

#### Test 9: Valid Tab Parameter
**URL:** `/dashboard/cliente/123?tab=packages`

**Expected:**
- ✅ Page loads successfully
- ✅ "Packages" tab is active
- ✅ Package data is fetched
- ✅ No console warnings

**Validation:**
```typescript
// Valid enum value
{ tab: "packages" }
```

---

#### Test 10: Invalid Tab (Not in Enum)
**URL:** `/dashboard/cliente/123?tab=invalid`

**Expected:**
- ✅ Page loads with default tab="info"
- ✅ Console warning in dev mode:
  ```
  [validateClientDetailParams] Invalid params: {
    raw: { tab: "invalid" },
    errors: { fieldErrors: { tab: ["Invalid enum value..."] } }
  }
  ```
- ✅ "Info" tab is active
- ✅ Only info data is fetched (no unnecessary package/history fetches)

**Validation:**
```typescript
// Invalid enum rejected, falls back to default
{ tab: "info" }
```

---

#### Test 11: Tab Injection Attempt
**URL:** `/dashboard/cliente/123?tab=packages'; DROP TABLE packages; --`

**Expected:**
- ✅ Page loads with default tab="info"
- ✅ Console warning in dev mode
- ✅ No SQL injection
- ✅ Only info data is fetched

---

### Edge Cases

#### Test 12: Empty Search Params
**URL:** `/dashboard`

**Expected:**
- ✅ Page loads with all defaults
- ✅ No console warnings
- ✅ DB query uses default params

**Validation:**
```typescript
{ page: 1, pageSize: 6, search: "", status: "all" }
```

---

#### Test 13: Whitespace in Search
**URL:** `/dashboard?search=   john   `

**Expected:**
- ✅ Page loads successfully
- ✅ Search string is trimmed to "john"
- ✅ DB query uses trimmed value

**Validation:**
```typescript
// Zod .trim() removes leading/trailing whitespace
{ page: 1, pageSize: 6, search: "john", status: "all" }
```

---

#### Test 14: Very Large Page Number
**URL:** `/dashboard?page=999999`

**Expected:**
- ✅ Page loads successfully
- ✅ Page number is validated as positive integer
- ✅ DB query returns empty results (no data on page 999999)
- ✅ UI shows "No results" message

**Validation:**
```typescript
// Valid positive integer, even if out of range
{ page: 999999, pageSize: 6, search: "", status: "all" }
```

---

#### Test 15: Decimal Page Number
**URL:** `/dashboard?page=2.5`

**Expected:**
- ✅ Page loads with page=2 (coerced to integer)
- ✅ No console warnings (z.coerce.number().int() handles this)

**Validation:**
```typescript
// Zod coerces to integer
{ page: 2, pageSize: 6, search: "", status: "all" }
```

---

## Performance Tests (Free-Tier Optimization)

### Test 16: Invalid Params Don't Trigger DB Queries

**Setup:**
1. Open browser DevTools Network tab
2. Filter for API/fetch requests

**Test:**
1. Navigate to `/dashboard?page=-1&status=Invalid`
2. Observe network requests

**Expected:**
- ✅ Only ONE DB query is made
- ✅ Query uses default params (page=1, status="all")
- ✅ No retry or additional queries
- ✅ No 500 errors from invalid params

**Validation:**
- Invalid params are caught by Zod BEFORE getDashboardClientsBase() is called
- DB query receives validated params only

---

### Test 17: Tab Validation Prevents Unnecessary Fetches

**Setup:**
1. Open browser DevTools Network tab

**Test:**
1. Navigate to `/dashboard/cliente/123?tab=invalid`
2. Observe network requests

**Expected:**
- ✅ Only info data is fetched
- ✅ NO packages query
- ✅ NO history/payments/sessions queries
- ✅ Console warning about invalid tab

**Validation:**
- Invalid tab falls back to "info"
- Server-side conditional fetching only fetches info data
- Free-tier optimized (minimal requests)

---

## Client-Side URL Sync Tests (NUQS)

### Test 18: Client-Side Filter Changes

**Setup:**
1. Navigate to `/dashboard`
2. Open browser DevTools Console

**Test:**
1. Change status filter to "Activo"
2. Observe URL and network

**Expected:**
- ✅ URL updates to `/dashboard?status=Activo`
- ✅ Page re-renders with new data
- ✅ NUQS useQueryStates syncs URL state
- ✅ Server validates params on re-render

---

### Test 19: Client-Side Tab Navigation

**Setup:**
1. Navigate to `/dashboard/cliente/123`
2. Open browser DevTools

**Test:**
1. Click "Packages" tab
2. Observe URL and network

**Expected:**
- ✅ URL updates to `/dashboard/cliente/123?tab=packages`
- ✅ NUQS useQueryStates syncs URL state
- ✅ Server validates tab param
- ✅ Package data is fetched

---

## Error Logging Tests (Dev Mode)

### Test 20: Console Warnings in Development

**Setup:**
1. Ensure `NODE_ENV=development`
2. Open browser DevTools Console

**Test:**
1. Navigate to `/dashboard?page=-1&status=Invalid`

**Expected:**
- ✅ Console warning appears:
  ```
  [validateDashboardParams] Invalid params: {
    raw: { page: "-1", status: "Invalid" },
    errors: {
      fieldErrors: {
        page: ["Number must be greater than 0"],
        status: ["Invalid enum value. Expected 'all' | 'Activo' | 'Inactivo', received 'Invalid'"]
      }
    }
  }
  ```

---

### Test 21: No Console Warnings in Production

**Setup:**
1. Build for production: `pnpm build`
2. Start production server: `pnpm start`
3. Open browser DevTools Console

**Test:**
1. Navigate to `/dashboard?page=-1&status=Invalid`

**Expected:**
- ✅ Page loads with defaults
- ✅ NO console warnings (process.env.NODE_ENV === 'production')
- ✅ Silent fallback to defaults

---

## TypeScript Type Safety Tests

### Test 22: Type Inference

**Code:**
```typescript
import { validateDashboardParams, DashboardParams } from "@/shared/lib/searchparams";

const params = validateDashboardParams({ page: "2", status: "Activo" });

// TypeScript should infer correct types
const page: number = params.page;        // ✅ number
const status: "all" | "Activo" | "Inactivo" = params.status; // ✅ enum
const search: string = params.search;    // ✅ string
```

**Expected:**
- ✅ No TypeScript errors
- ✅ Full autocomplete for params properties
- ✅ Type-safe enum values

---

## Summary Checklist

### Server-Side Validation
- [ ] Invalid page numbers fall back to default (1)
- [ ] Invalid pageSize falls back to default (6)
- [ ] Invalid status falls back to default ("all")
- [ ] Invalid tab falls back to default ("info")
- [ ] Validation happens BEFORE DB queries
- [ ] Console warnings in dev mode
- [ ] No console warnings in production

### Client-Side URL Sync
- [ ] NUQS useQueryStates syncs URL state
- [ ] Filter changes update URL
- [ ] Tab changes update URL
- [ ] URL changes trigger re-renders

### Security
- [ ] SQL injection attempts are handled safely
- [ ] XSS attempts are escaped in UI
- [ ] Extra/unknown params are ignored

### Performance (Free-Tier Optimization)
- [ ] Invalid params don't trigger DB queries
- [ ] Invalid tab doesn't fetch unnecessary data
- [ ] Only one DB query per page load
- [ ] No retry/fallback queries

### TypeScript
- [ ] Full type inference for validated params
- [ ] Autocomplete for enum values
- [ ] No type errors in consuming code

---

## Running Tests

### Manual Testing
1. Start dev server: `pnpm dev`
2. Open browser to `http://localhost:3000`
3. Run through each test scenario above
4. Check console for warnings (dev mode only)
5. Verify UI behavior matches expectations

### Automated Testing (Future)
Consider adding:
- Unit tests for Zod schemas
- Integration tests for validation functions
- E2E tests for URL param handling

---

## Troubleshooting

### Issue: Console warnings not appearing
**Solution:** Ensure `NODE_ENV=development` in `.env.local`

### Issue: Params not validating
**Solution:** Check that you're using `validateDashboardParams()` or `validateClientDetailParams()`, not the deprecated NUQS caches

### Issue: TypeScript errors
**Solution:** Ensure you're importing types from `@/shared/lib/searchparams`:
```typescript
import type { DashboardParams, ClientDetailParams } from "@/shared/lib/searchparams";
```

---

## Next Steps

After validating all tests:
1. ✅ Remove deprecated NUQS caches (dashboardCache, clientDetailCache)
2. ✅ Update all server components to use Zod validation
3. ✅ Add unit tests for Zod schemas
4. ✅ Document validation patterns for future features
