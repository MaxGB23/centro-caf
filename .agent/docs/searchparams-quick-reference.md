# Search Params Validation - Quick Reference

## TL;DR

- **Server Components**: Use `validateDashboardParams()` or `validateClientDetailParams()`
- **Client Components**: Use `useQueryStates(dashboardSearchParams)` for URL sync
- **Validation**: Zod handles all validation (strict, type-safe)
- **URL Sync**: NUQS handles client-side URL state synchronization

---

## Server Component Usage

### Dashboard Page

```typescript
import { validateDashboardParams } from "@/shared/lib/searchparams";

export default async function Page({ searchParams }: { searchParams: Promise<...> }) {
  const params = await searchParams;
  const { page, pageSize, search, status } = validateDashboardParams(params);
  
  // page, pageSize, search, status are guaranteed to be valid
  const data = await getDashboardClientsBase({ page, pageSize, search, status });
}
```

**Returns:**
```typescript
{
  page: number;        // >= 1, default: 1
  pageSize: number;    // >= 1, default: 6
  search: string;      // trimmed, default: ""
  status: "all" | "Activo" | "Inactivo"; // default: "all"
}
```

---

### Client Detail Page

```typescript
import { validateClientDetailParams } from "@/shared/lib/searchparams";

export default async function Page({ searchParams }: { searchParams: Promise<...> }) {
  const { tab } = validateClientDetailParams(await searchParams);
  
  // tab is guaranteed to be 'info' | 'packages' | 'history'
  if (tab === 'packages') {
    const packages = await getClientPackages(id);
  }
}
```

**Returns:**
```typescript
{
  tab: "info" | "packages" | "history"; // default: "info"
}
```

---

## Client Component Usage

### Dashboard Filters

```typescript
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

  return (
    <select value={queryParams.status} onChange={(e) => handleStatusChange(e.target.value)}>
      <option value="all">All</option>
      <option value="Activo">Active</option>
      <option value="Inactivo">Inactive</option>
    </select>
  );
}
```

---

### Tab Navigation

```typescript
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

  return (
    <Tabs value={tab} onValueChange={handleTabChange}>
      <TabsList>
        <TabsTrigger value="info">Info</TabsTrigger>
        <TabsTrigger value="packages">Packages</TabsTrigger>
        <TabsTrigger value="history">History</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
```

---

## Adding New Schemas

### Step 1: Define Zod Schema

```typescript
// src/shared/lib/searchparams.ts

export const myNewParamsSchema = z.object({
  view: z.enum(['grid', 'list']).default('grid'),
  sort: z.enum(['name', 'date', 'status']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

export type MyNewParams = z.infer<typeof myNewParamsSchema>;
```

---

### Step 2: Create Validation Function

```typescript
// src/shared/lib/searchparams.ts

export function validateMyNewParams(
  searchParams: { [key: string]: string | string[] | undefined }
): MyNewParams {
  const rawParams = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ])
  );

  const result = myNewParamsSchema.safeParse(rawParams);

  if (!result.success) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[validateMyNewParams] Invalid params:', {
        raw: rawParams,
        errors: result.error.flatten(),
      });
    }
    return myNewParamsSchema.parse({});
  }

  return result.data;
}
```

---

### Step 3: Create NUQS Config (for client-side)

```typescript
// src/shared/lib/searchparams.ts

export const myNewSearchParams = {
  view: parseAsStringLiteral(['grid', 'list']).withDefault('grid'),
  sort: parseAsStringLiteral(['name', 'date', 'status']).withDefault('name'),
  order: parseAsStringLiteral(['asc', 'desc']).withDefault('asc'),
};
```

---

### Step 4: Use in Server Component

```typescript
import { validateMyNewParams } from "@/shared/lib/searchparams";

export default async function Page({ searchParams }: { searchParams: Promise<...> }) {
  const { view, sort, order } = validateMyNewParams(await searchParams);
  
  const data = await getMyData({ view, sort, order });
}
```

---

### Step 5: Use in Client Component

```typescript
'use client';
import { useQueryStates } from 'nuqs';
import { myNewSearchParams } from '@/shared/lib/searchparams';

export function MyComponent() {
  const [queryParams, setQueryParams] = useQueryStates(myNewSearchParams);

  const handleViewChange = (view: string) => {
    setQueryParams({ view });
  };
}
```

---

## Common Patterns

### Numeric Params (Page, PageSize, etc.)

```typescript
page: z.coerce.number().int().positive().default(1),
pageSize: z.coerce.number().int().positive().default(10),
```

**Validation:**
- ✅ `"2"` → `2`
- ✅ `"2.5"` → `2` (coerced to int)
- ❌ `"-1"` → `1` (default)
- ❌ `"0"` → `1` (default)
- ❌ `"abc"` → `1` (default)

---

### String Params (Search, Name, etc.)

```typescript
search: z.string().trim().default(''),
name: z.string().min(1).max(100).default(''),
```

**Validation:**
- ✅ `"john"` → `"john"`
- ✅ `"  john  "` → `"john"` (trimmed)
- ✅ `""` → `""` (default)

---

### Enum Params (Status, Tab, etc.)

```typescript
status: z.enum(['all', 'active', 'inactive']).default('all'),
tab: z.enum(['info', 'packages', 'history']).default('info'),
```

**Validation:**
- ✅ `"active"` → `"active"`
- ❌ `"invalid"` → `"all"` (default)
- ❌ `"Active"` → `"all"` (case-sensitive)

---

### Boolean Params

```typescript
showArchived: z.coerce.boolean().default(false),
```

**Validation:**
- ✅ `"true"` → `true`
- ✅ `"false"` → `false`
- ✅ `"1"` → `true`
- ✅ `"0"` → `false`
- ❌ `"yes"` → `false` (default)

---

### Optional Params

```typescript
filter: z.string().optional(),
```

**Validation:**
- ✅ `"value"` → `"value"`
- ✅ `undefined` → `undefined`

---

### Date Params

```typescript
startDate: z.coerce.date().optional(),
endDate: z.coerce.date().optional(),
```

**Validation:**
- ✅ `"2024-01-01"` → `Date(2024-01-01)`
- ❌ `"invalid"` → `undefined`

---

## Debugging

### Enable Dev Warnings

Ensure `NODE_ENV=development` in `.env.local`:

```env
NODE_ENV=development
```

### Check Console for Warnings

Invalid params will log warnings:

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

## TypeScript Tips

### Import Types

```typescript
import type { DashboardParams, ClientDetailParams } from "@/shared/lib/searchparams";

function myFunction(params: DashboardParams) {
  // params.page is number
  // params.status is "all" | "Activo" | "Inactivo"
}
```

---

### Infer Types from Schemas

```typescript
import { z } from 'zod';

const mySchema = z.object({
  foo: z.string(),
  bar: z.number(),
});

type MyType = z.infer<typeof mySchema>;
// MyType = { foo: string; bar: number; }
```

---

## Testing

### Test Invalid Params

```typescript
// URL: /dashboard?page=-1&status=Invalid

// Expected:
// - Page loads with defaults (page=1, status="all")
// - Console warning in dev mode
// - No DB query with invalid params
```

---

### Test Valid Params

```typescript
// URL: /dashboard?page=2&status=Activo

// Expected:
// - Page loads with page=2, status="Activo"
// - No console warnings
// - DB query with valid params
```

---

## Common Mistakes

### ❌ Using NUQS for Server-Side Validation

```typescript
// ❌ DON'T DO THIS
import { dashboardCache } from "@/shared/lib/searchparams";

const { page } = dashboardCache.parse(params); // Limited validation
```

**Fix:**
```typescript
// ✅ DO THIS
import { validateDashboardParams } from "@/shared/lib/searchparams";

const { page } = validateDashboardParams(params); // Strict Zod validation
```

---

### ❌ Using Zod for Client-Side URL Sync

```typescript
// ❌ DON'T DO THIS
import { dashboardParamsSchema } from "@/shared/lib/searchparams";

const [queryParams, setQueryParams] = useState(dashboardParamsSchema.parse({}));
```

**Fix:**
```typescript
// ✅ DO THIS
import { useQueryStates } from 'nuqs';
import { dashboardSearchParams } from '@/shared/lib/searchparams';

const [queryParams, setQueryParams] = useQueryStates(dashboardSearchParams);
```

---

### ❌ Forgetting to Await searchParams

```typescript
// ❌ DON'T DO THIS
export default async function Page({ searchParams }: { searchParams: Promise<...> }) {
  const { page } = validateDashboardParams(searchParams); // Error: searchParams is a Promise
}
```

**Fix:**
```typescript
// ✅ DO THIS
export default async function Page({ searchParams }: { searchParams: Promise<...> }) {
  const params = await searchParams;
  const { page } = validateDashboardParams(params);
}
```

---

## Resources

- **Architecture Docs**: `.agent/docs/searchparams-architecture.md`
- **Testing Guide**: `.agent/docs/searchparams-validation-tests.md`
- **Zod Docs**: https://zod.dev
- **NUQS Docs**: https://nuqs.47ng.com
