# Search Params Validation - Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        SEARCH PARAMS VALIDATION                          │
│                         Zod + NUQS Architecture                          │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                              CLIENT SIDE                                 │
└─────────────────────────────────────────────────────────────────────────┘

    User Interaction (e.g., filter change, tab click)
                        ↓
    ┌──────────────────────────────────────────┐
    │  Client Component                        │
    │  (e.g., SearchFilter, ClientDetailView)  │
    │                                          │
    │  useQueryStates(dashboardSearchParams)   │
    │  ↓                                       │
    │  setQueryParams({ status: 'Activo' })    │
    └──────────────────────────────────────────┘
                        ↓
    ┌──────────────────────────────────────────┐
    │  NUQS (URL State Sync)                   │
    │  - Updates URL                           │
    │  - Triggers Next.js navigation           │
    └──────────────────────────────────────────┘
                        ↓
              URL: /dashboard?status=Activo
                        ↓
    ┌──────────────────────────────────────────┐
    │  Next.js Router                          │
    │  - Re-renders Server Component           │
    └──────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                              SERVER SIDE                                 │
└─────────────────────────────────────────────────────────────────────────┘

    ┌──────────────────────────────────────────┐
    │  Server Component                        │
    │  (e.g., Dashboard Page)                  │
    │                                          │
    │  const params = await searchParams;      │
    │  ↓                                       │
    │  validateDashboardParams(params)         │
    └──────────────────────────────────────────┘
                        ↓
    ┌──────────────────────────────────────────┐
    │  Zod Validation                          │
    │  - dashboardParamsSchema.safeParse()     │
    │  - Validates types, enums, ranges        │
    │  - Returns validated data OR defaults    │
    └──────────────────────────────────────────┘
                        ↓
            ┌───────────────────────┐
            │  Validation Success?  │
            └───────────────────────┘
                    ↓         ↓
                  YES        NO
                    ↓         ↓
        ┌───────────────┐  ┌─────────────────────────┐
        │ Return Valid  │  │ Log Warning (dev mode)  │
        │ Data          │  │ Return Defaults         │
        └───────────────┘  └─────────────────────────┘
                    ↓         ↓
                    └─────────┘
                        ↓
    ┌──────────────────────────────────────────┐
    │  Validated Params                        │
    │  { page: 1, status: 'Activo', ... }      │
    └──────────────────────────────────────────┘
                        ↓
    ┌──────────────────────────────────────────┐
    │  DB Query (Prisma)                       │
    │  - getDashboardClientsBase()             │
    │  - Uses ONLY validated params            │
    │  - No invalid params reach DB            │
    └──────────────────────────────────────────┘
                        ↓
    ┌──────────────────────────────────────────┐
    │  Render UI                               │
    │  - DataTable with validated data         │
    └──────────────────────────────────────────┘
```

---

## Data Flow: Valid Params

```
URL: /dashboard?page=2&status=Activo

┌─────────────────────────────────────────────────────────────────┐
│ 1. Next.js searchParams                                         │
│    { page: "2", status: "Activo" }                              │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 2. validateDashboardParams()                                    │
│    - Convert to plain object                                    │
│    - Run Zod safeParse()                                        │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 3. Zod Validation (SUCCESS)                                     │
│    ✅ page: "2" → 2 (coerced to number)                         │
│    ✅ status: "Activo" (valid enum)                             │
│    ✅ pageSize: undefined → 6 (default)                         │
│    ✅ search: undefined → "" (default)                          │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4. Return Validated Data                                        │
│    { page: 2, pageSize: 6, search: "", status: "Activo" }       │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 5. DB Query                                                     │
│    getDashboardClientsBase({ page: 2, status: "Activo", ... })  │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 6. Render UI                                                    │
│    ✅ Shows page 2 with "Activo" filter                         │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow: Invalid Params

```
URL: /dashboard?page=-1&status=Invalid

┌─────────────────────────────────────────────────────────────────┐
│ 1. Next.js searchParams                                         │
│    { page: "-1", status: "Invalid" }                            │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 2. validateDashboardParams()                                    │
│    - Convert to plain object                                    │
│    - Run Zod safeParse()                                        │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 3. Zod Validation (FAILURE)                                     │
│    ❌ page: -1 (must be positive)                               │
│    ❌ status: "Invalid" (not in enum)                           │
│                                                                 │
│    Errors:                                                      │
│    - page: ["Number must be greater than 0"]                   │
│    - status: ["Invalid enum value..."]                         │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4. Log Warning (dev mode only)                                 │
│    console.warn('[validateDashboardParams] Invalid params:', {  │
│      raw: { page: "-1", status: "Invalid" },                   │
│      errors: { ... }                                            │
│    })                                                           │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 5. Return Defaults                                              │
│    { page: 1, pageSize: 6, search: "", status: "all" }          │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 6. DB Query (with defaults)                                    │
│    getDashboardClientsBase({ page: 1, status: "all", ... })     │
│    ✅ No invalid params reach DB                                │
└─────────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────────┐
│ 7. Render UI                                                    │
│    ✅ Shows page 1 with "all" filter (safe fallback)            │
│    ✅ No crash, no error                                        │
└─────────────────────────────────────────────────────────────────┘
```

---

## Component Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     src/shared/lib/searchparams.ts                       │
└─────────────────────────────────────────────────────────────────────────┘

    ┌───────────────────────────────────────────────────────────────┐
    │  ZOD SCHEMAS                                                  │
    │  - dashboardParamsSchema                                      │
    │  - clientDetailParamsSchema                                   │
    │  ↓                                                            │
    │  TYPESCRIPT TYPES                                             │
    │  - DashboardParams                                            │
    │  - ClientDetailParams                                         │
    │  ↓                                                            │
    │  VALIDATION FUNCTIONS                                         │
    │  - validateDashboardParams()                                  │
    │  - validateClientDetailParams()                               │
    │  ↓                                                            │
    │  NUQS CONFIGURATION                                           │
    │  - dashboardSearchParams (client-side URL sync)               │
    │  - clientDetailSearchParams (client-side URL sync)            │
    │  ↓                                                            │
    │  DEPRECATED CACHES                                            │
    │  - dashboardCache (legacy)                                    │
    │  - clientDetailCache (legacy)                                 │
    └───────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                          SERVER COMPONENTS                               │
└─────────────────────────────────────────────────────────────────────────┘

    ┌───────────────────────────────────────────────────────────────┐
    │  src/app/(dashboard)/dashboard/page.tsx                       │
    │                                                               │
    │  import { validateDashboardParams } from "@/shared/lib/..."   │
    │                                                               │
    │  const { page, status } = validateDashboardParams(params);    │
    │  const data = await getDashboardClientsBase({ page, status });│
    └───────────────────────────────────────────────────────────────┘

    ┌───────────────────────────────────────────────────────────────┐
    │  src/app/(dashboard)/dashboard/cliente/[id]/page.tsx          │
    │                                                               │
    │  import { validateClientDetailParams } from "@/shared/lib/..." │
    │                                                               │
    │  const { tab } = validateClientDetailParams(params);          │
    │  if (tab === 'packages') { ... }                              │
    └───────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                          CLIENT COMPONENTS                               │
└─────────────────────────────────────────────────────────────────────────┘

    ┌───────────────────────────────────────────────────────────────┐
    │  src/shared/components/data-table/data-table.tsx              │
    │                                                               │
    │  import { useQueryStates } from 'nuqs';                       │
    │  import { dashboardSearchParams } from "@/shared/lib/..."     │
    │                                                               │
    │  const [queryParams, setQueryParams] =                        │
    │    useQueryStates(dashboardSearchParams);                     │
    └───────────────────────────────────────────────────────────────┘

    ┌───────────────────────────────────────────────────────────────┐
    │  src/modules/clients/components/client-detail-view.tsx        │
    │                                                               │
    │  import { useQueryStates } from 'nuqs';                       │
    │  import { clientDetailSearchParams } from "@/shared/lib/..."  │
    │                                                               │
    │  const [{ tab }, setQueryParams] =                            │
    │    useQueryStates(clientDetailSearchParams);                  │
    └───────────────────────────────────────────────────────────────┘
```

---

## Validation Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         VALIDATION PIPELINE                              │
└─────────────────────────────────────────────────────────────────────────┘

    Raw URL Params
    { page: "-1", status: "Invalid", extra: "ignored" }
                        ↓
    ┌──────────────────────────────────────────┐
    │  Step 1: Convert to Plain Object         │
    │  - Handle array values (take first)      │
    │  - Remove undefined values               │
    └──────────────────────────────────────────┘
                        ↓
    Plain Object
    { page: "-1", status: "Invalid", extra: "ignored" }
                        ↓
    ┌──────────────────────────────────────────┐
    │  Step 2: Zod safeParse()                 │
    │  - Coerce types (string → number)        │
    │  - Validate enums                        │
    │  - Validate ranges (positive, etc.)      │
    │  - Apply defaults                        │
    │  - Ignore extra keys                     │
    └──────────────────────────────────────────┘
                        ↓
            ┌───────────────────────┐
            │  Validation Result    │
            └───────────────────────┘
                    ↓         ↓
                SUCCESS    FAILURE
                    ↓         ↓
        ┌───────────────┐  ┌─────────────────────────┐
        │ Return        │  │ Log Warning (dev)       │
        │ result.data   │  │ Return Defaults         │
        └───────────────┘  └─────────────────────────┘
                    ↓         ↓
                    └─────────┘
                        ↓
    Validated Params (Type-Safe)
    { page: 1, pageSize: 6, search: "", status: "all" }
```

---

## Type Safety Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         TYPE INFERENCE                                   │
└─────────────────────────────────────────────────────────────────────────┘

    Zod Schema
    ┌──────────────────────────────────────────┐
    │ const dashboardParamsSchema = z.object({ │
    │   page: z.coerce.number().int()...       │
    │   status: z.enum(['all', 'Activo'])...   │
    │ });                                      │
    └──────────────────────────────────────────┘
                        ↓
    TypeScript Type (Inferred)
    ┌──────────────────────────────────────────┐
    │ type DashboardParams = {                 │
    │   page: number;                          │
    │   pageSize: number;                      │
    │   search: string;                        │
    │   status: "all" | "Activo" | "Inactivo"; │
    │ }                                        │
    └──────────────────────────────────────────┘
                        ↓
    Validation Function (Type-Safe)
    ┌──────────────────────────────────────────┐
    │ function validateDashboardParams(        │
    │   searchParams: { ... }                  │
    │ ): DashboardParams {                     │
    │   // ...                                 │
    │ }                                        │
    └──────────────────────────────────────────┘
                        ↓
    Usage (Full Autocomplete)
    ┌──────────────────────────────────────────┐
    │ const params = validateDashboardParams();│
    │ params.page      // number               │
    │ params.status    // "all" | "Activo" ... │
    │ params.          // ← autocomplete!      │
    └──────────────────────────────────────────┘
```

---

## Security Layers

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         SECURITY LAYERS                                  │
└─────────────────────────────────────────────────────────────────────────┘

    User Input (URL)
    /dashboard?status='; DROP TABLE clients; --
                        ↓
    ┌──────────────────────────────────────────┐
    │  Layer 1: Zod Enum Validation            │
    │  - Rejects invalid enum values           │
    │  - Falls back to safe default            │
    │  ✅ Blocked: "'; DROP TABLE..."          │
    └──────────────────────────────────────────┘
                        ↓
    Validated Params
    { status: "all" }
                        ↓
    ┌──────────────────────────────────────────┐
    │  Layer 2: Prisma Parameterized Queries   │
    │  - No string concatenation               │
    │  - SQL injection impossible              │
    │  ✅ Safe: WHERE status = $1              │
    └──────────────────────────────────────────┘
                        ↓
    DB Query (Safe)
    SELECT * FROM clients WHERE status = 'all'
                        ↓
    ┌──────────────────────────────────────────┐
    │  Layer 3: React Auto-Escaping            │
    │  - All strings escaped in UI             │
    │  - XSS impossible                        │
    │  ✅ Safe: <div>{status}</div>            │
    └──────────────────────────────────────────┘
                        ↓
    Rendered UI (Safe)
    <div>all</div>
```

---

## Performance Optimization

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    FREE-TIER OPTIMIZATION                                │
└─────────────────────────────────────────────────────────────────────────┘

    BEFORE (NUQS Only)
    ┌──────────────────────────────────────────┐
    │ URL: /dashboard?page=-1                  │
    │  ↓                                       │
    │ dashboardCache.parse()                   │
    │  ↓                                       │
    │ { page: -1 }  ← Invalid!                 │
    │  ↓                                       │
    │ getDashboardClientsBase({ page: -1 })    │
    │  ↓                                       │
    │ ❌ DB Query with invalid page            │
    │ ❌ Wasted request                        │
    │ ❌ Potential error                       │
    └──────────────────────────────────────────┘

    AFTER (Zod + NUQS)
    ┌──────────────────────────────────────────┐
    │ URL: /dashboard?page=-1                  │
    │  ↓                                       │
    │ validateDashboardParams()                │
    │  ↓                                       │
    │ Zod Validation: page=-1 ❌ REJECTED      │
    │  ↓                                       │
    │ { page: 1 }  ← Safe default              │
    │  ↓                                       │
    │ getDashboardClientsBase({ page: 1 })     │
    │  ↓                                       │
    │ ✅ DB Query with valid page              │
    │ ✅ No wasted request                     │
    │ ✅ No error                              │
    └──────────────────────────────────────────┘

    BENEFIT: Invalid params blocked BEFORE DB query
    → Saves free-tier request quota
    → Improves performance
    → Better UX (no errors)
```

---

## Legend

```
✅ Success / Valid
❌ Failure / Invalid
⏳ Pending / In Progress
↓  Data Flow
→  Transformation
```
