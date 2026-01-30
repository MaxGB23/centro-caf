---
description: Documentation of the modular Data Table architecture using TanStack Table v8, DnD Kit, and Nuqs for state management.
---

# 📊 Data Table Architecture

This project implements a highly modular and reusable Data Table system based on **TanStack Table v8** (Headless UI), **DnD Kit** (Drag & Drop), and **Nuqs** (URL State Management).

## 1. Core Structure (`src/shared/components/data-table`)

The shared component is a "dumb" UI shell. It does not handle logic, fetching, or state. It only renders what it receives.

- **`data-table.tsx`**: The main wrapper.
  - Receives `table` instance from parent.
  - Composes `TableContent` (headers, rows, dnd-context) and `PaginationControls`.
- **`components/`**:
  - `table-content.tsx`: Handles the actual `<table>` tag, headers, and `DndContext` provider inside `<tbody>`.
  - `pagination-controls.tsx`: Standard pagination UI (Previous, Next, Page Size).
  - `table-header-group.tsx` / `table-row.tsx`: Atomic presentation components.
- **`hooks/`**:
  - `use-table-persistence.ts`: Custom hook to save column visibility in `localStorage`.

---

## 2. Implementation Pattern (Module Level)

Each module (e.g., `Clients`, `Users`) implements a "Smart Table" wrapper that manages state and configures the instance.

### File Structure per Module
```text
src/modules/[module]/components/tables/
├── [module]-table.tsx         # Smart Component (Main Entry)
├── [module]-columns.tsx       # Column Definitions (Defines cell renderers)
├── [module]-table-toolbar.tsx # Filters, Search, ViewOptions
└── [module]-search-filter.tsx # Specific filter logic (optional)
```

### Key Components

#### A. The Smart Table (`[module]-table.tsx`)
Responsive for:
1.  **State Management (NUQS)**: Syncs `page`, `pageSize`, `search`, `filters` with URL search params.
2.  **TanStack Instance**: Initializes `useReactTable` with:
    - `manualPagination: true` (Server-side pagination).
    - `manualFiltering: true` (Server-side filtering).
    - `onPaginationChange`: Custom handler to update URL params via `setPage/setPageSize`.
3.  **Drag & Drop State**: Manages local sorting state if needed.

#### B. Columns (`[module]-columns.tsx`)
Defines the schema of the table.
- Uses `accessorKey` for direct data mapping.
- Uses `cell` for custom rendering (Badges, Dates, Actions).
- **Best Practice**: Keep `cell` simple; meaningful logic belongs in separate components.

#### C. Toolbar (`[module]-table-toolbar.tsx`)
Contains the controls *above* the table.
1.  **Search Input**: Updates the `search` state.
2.  **Faceted Filters**: Dropdowns for status/role filtering.
3.  **DataTableViewOptions**: Toggle for column visibility (passed from `table`).
4.  **Action Buttons**: e.g., "Create User", "Export".

---

## 3. Advanced Features & Discrepancies

### 👁️ Column Visibility (`columnVisibility`)
- **Clients Module**: Implements persistence.
  - Uses `useColumnVisibilityPersistence`.
  - Passes `columnVisibility` + `setColumnVisibility` to `useReactTable`.
  - `ClientsTableToolbar` includes `<DataTableViewOptions table={table} />` to let users toggle columns.
- **Users Module**: **SIMPLIFIED Implementation**.
  - Does **NOT** track `columnVisibility` state.
  - Does **NOT** include `<DataTableViewOptions />`.
  - *Why?* The table is simple enough that hiding columns wasn't deemed necessary yet.
  - *Refactor Opportunity:* To add visibility to Users, just replicate the `useColumnVisibilityPersistence` hook pattern from Clients.

### 🔍 Filtering Strategy
- **Server-Side**: The primary filtering happens via URL params sent to the backend (`prisma.findMany`).
- **Client-Side (Visual)**: `columnFilters` state in `useReactTable` is updated purely to reflect the URL state for UI consistency, but `manualFiltering: true` prevents TanStack from trying to filter the data array locally.

---

## 4. How to Create a New Table

1.  **Define Columns**: Create `[new]-columns.tsx`.
2.  **Create Toolbar**: Copy `users-table-toolbar.tsx` (simple) or `clients-table-toolbar.tsx` (advanced).
3.  **Implement Smart Table**:
    - Copy `users-table.tsx`.
    - Replace `usersSearchParams` with your module's params.
    - If you need column hiding: copy the `useColumnVisibilityPersistence` logic from `clients-table.tsx`.
    - Connect `columns` and `toolbar`.

---

## 5. Decision Matrix: Simple vs Advanced

| Feature | Simple Table (Users) | Advanced Table (Clients) |
| :--- | :--- | :--- |
| **Pagination** | ✅ URL Sync | ✅ URL Sync |
| **Search** | ✅ URL Sync | ✅ URL Sync |
| **Filtering** | ✅ Basic (Role) | ✅ Advanced (Date Range, Multiple) |
| **Column Toggle** | ❌ No | ✅ Persisted in LocalStorage |
| **Selection** | ❌ No | ✅ Multi-row Selection |
| **Drag & Drop** | ⚠️ Skeleton (Ready) | ✅ Functional |

Use the **Users** pattern for simple administration lists.
Use the **Clients** pattern for data-heavy operational views where users need customization.

---

## 6. Static Tables (No Shared Components)

For **ultra-simple tables** with:
- No pagination (< 20 rows expected).
- No search or filters.
- No drag & drop.
- No column visibility toggles.

**Do NOT use the shared `DataTable` system.** Instead, implement a standalone component.

### Example: `package-definitions`

**File Structure:**
```text
src/modules/package-definitions/components/tables/
├── packages-def-table.tsx    # Self-contained table
└── packages-def-columns.tsx  # Column definitions
```

**Implementation Pattern:**
```tsx
// packages-def-table.tsx
import { useReactTable, getCoreRowModel, flexRender } from "@tanstack/react-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/table";

export function PackagesDefTable({ data }: { data: PackageDef[] }) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(), // Only core model, no pagination/filtering
  });

  return (
    <div className="space-y-4">
      {/* Inline Toolbar */}
      <div className="flex items-center justify-between">
        <h2>Listado de Paquetes</h2>
        <Button onClick={() => setShowCreateDialog(true)}>
          Nuevo Paquete
        </Button>
      </div>

      {/* Manual Table Rendering */}
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map(headerGroup => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <TableHead key={header.id}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map(row => (
            <TableRow key={row.id}>
              {row.getVisibleCells().map(cell => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
```

### When to Use This Pattern
- **Admin Configuration Pages**: Package Definitions, System Settings, Role Management.
- **Reference Data**: Small lookup tables (< 50 rows).
- **Static Dashboards**: Summary tables without interactivity.

### Benefits
- **Zero Overhead**: No unused DnD sensors, no pagination state, no URL sync.
- **Faster Development**: One file, inline logic, no abstraction layers.
- **Easier Maintenance**: No need to understand the shared system for simple cases.

---

## 7. Decision Tree

```text
Does your table need pagination?
├─ YES → Use Shared DataTable System
│   ├─ Need column visibility? → Use Clients pattern
│   └─ Simple filters only? → Use Users pattern
└─ NO (< 20 rows) → Use Static Table Pattern
    └─ Render manually with flexRender
```

---

## 8. Embedded Tables (Within Cards)

### Context
Some tables are rendered **inside Cards** (e.g., `payments-list`, `sessions-list`). These require special handling for borders and spacing.

### Border Strategy

**Rule:** If a table is inside a `<Card>`, **do NOT add a border to the table itself**.

**Rationale:**
- The `Card` component already provides a visual container (border, shadow, padding).
- Adding a border to the inner `Table` creates visual redundancy ("double border").
- This is a standard UI pattern in modern design systems (shadcn/ui, Material UI, etc.).

**Visual Comparison:**
```
❌ Double Border (Avoid):
┌─────────────────┐  Card border
│ ┌─────────────┐ │  Table border (redundant)
│ │   Data      │ │
│ └─────────────┘ │
└─────────────────┘

✅ Single Border (Correct):
┌─────────────────┐  Card border
│   Data          │  Table without border
└─────────────────┘
```

### Implementation with `SimpleDataTable`

To support both standalone and embedded tables, `SimpleDataTable` should accept a `showBorder` prop:

```tsx
interface SimpleDataTableProps<TData, TValue> {
  data: TData[];
  columns: ColumnDef<TData, TValue>[];
  emptyMessage?: string;
  className?: string;
  showBorder?: boolean; // Default: true
}

export function SimpleDataTable<TData, TValue>({
  showBorder = true,
  ...props
}: SimpleDataTableProps<TData, TValue>) {
  return (
    <div className={cn(
      { "rounded-md border": showBorder },
      className
    )}>
      <Table>
        {/* ... */}
      </Table>
    </div>
  );
}
```

**Usage Examples:**

```tsx
// Standalone table (e.g., packages-list)
<SimpleDataTable 
  data={packages} 
  columns={columns}
  showBorder={true} // or omit (default)
/>

// Embedded in Card (e.g., payments-list, sessions-list)
<Card>
  <CardHeader>
    <CardTitle>Historial de pagos</CardTitle>
  </CardHeader>
  <CardContent>
    <SimpleDataTable 
      data={payments} 
      columns={columns}
      showBorder={false} // No border inside Card
    />
  </CardContent>
</Card>
```

---

## 9. Migration Guide: List Components → SimpleDataTable

### Current State
The following components manually render tables with `flexRender`:
- `packages-list.tsx` (standalone, with border)
- `payments-list.tsx` (inside Card, no border)
- `sessions-list.tsx` (inside Card, no border)

### Migration Steps

1.  **Define Columns** (if not already using TanStack format):
    ```tsx
    // payments-columns.tsx
    export const columns: ColumnDef<Payment>[] = [
      { accessorKey: "date", header: "Fecha", cell: ({ row }) => formatDate(row.getValue("date")) },
      { accessorKey: "amount", header: "Monto", cell: ({ row }) => formatCurrency(row.getValue("amount")) },
      // ...
    ];
    ```

2.  **Replace Manual Rendering**:
    ```tsx
    // Before
    <Table>
      <TableHeader>
        {/* Manual header mapping */}
      </TableHeader>
      <TableBody>
        {payments.map(payment => (
          <TableRow>
            {/* Manual cell rendering */}
          </TableRow>
        ))}
      </TableBody>
    </Table>

    // After
    <SimpleDataTable 
      data={payments} 
      columns={columns}
      showBorder={false} // if inside Card
      emptyMessage="No hay pagos registrados"
    />
    ```

3.  **Handle Actions Column**:
    - Keep the `DropdownMenu` logic in the column definition's `cell` renderer.
    - State management (dialogs, selected item) remains in the parent component.

### Benefits of Migration
- ✅ **Reduced Boilerplate**: ~30 lines → 5 lines per table.
- ✅ **Consistent Empty States**: Automatic "No hay resultados" message.
- ✅ **Easier Styling Updates**: Change border/spacing globally.
- ✅ **Type Safety**: TanStack enforces column/data alignment.

### When NOT to Migrate
- If the table has **highly custom rendering** that doesn't fit the column model.
- If you need **row grouping** or **expandable rows** (requires advanced TanStack features).

---

## 10. Row Grouping (Advanced Feature)

> [!WARNING]  
> **Not Recommended for This Project**  
> Row grouping is **NOT recommended** for the current implementation due to:
> - **Small Page Size**: Default pagination shows only 6 records per page. Grouping 6 items provides minimal UX benefit.
> - **Drag & Drop Conflict**: Active DnD functionality conflicts with grouping (users can't drag between collapsed groups).
> - **Complexity vs Value**: 5-7 hours of development for negligible improvement on small datasets.
> 
> **Recommended Alternatives**: Use visual grouping (CSS color-coding), sorting, or tabs instead. See "Alternative: Visual Grouping Without TanStack" section below.

### Overview
Row grouping allows users to organize table data by grouping rows based on column values (e.g., group clients by status, users by role). This is a **client-side visual feature** that does not affect the underlying data or server queries.

> [!NOTE]  
> **Current Status:** Row grouping is **NOT implemented** in the current Data Table system. This section serves as a guide for future implementation.

### Complexity Assessment
- **Implementation Difficulty:** MEDIUM-HIGH (6-7/10)
- **Estimated Effort:** 5-7 hours
- **Lines of Code:** ~125 new lines across multiple files

---

### Implementation Guide

#### 1. Enable Grouping in Table Instance

**Files to modify:** `clients-table.tsx`, `users-table.tsx`

```tsx
import { getGroupedRowModel, getExpandedRowModel } from "@tanstack/react-table";

// Add state
const [grouping, setGrouping] = useState<GroupingState>([]);
const [expanded, setExpanded] = useState<ExpandedState>({});

const table = useReactTable({
  data,
  columns,
  state: {
    sorting,
    columnVisibility,
    rowSelection,
    columnFilters,
    pagination,
    grouping,    // 🆕 Add grouping state
    expanded,    // 🆕 Add expansion state
  },
  onGroupingChange: setGrouping,      // 🆕
  onExpandedChange: setExpanded,      // 🆕
  getGroupedRowModel: getGroupedRowModel(),   // 🆕 Required for grouping
  getExpandedRowModel: getExpandedRowModel(), // 🆕 Required for expand/collapse
  // ... other models
});
```

---

#### 2. Add Grouping Toggle to Column Headers

**Files to modify:** `clients-columns.tsx`, `users-columns.tsx`

```tsx
import { FoldVertical, UnfoldVertical } from "lucide-react";

{
  accessorKey: "clientStatus",
  header: ({ column }) => (
    <div className="flex items-center gap-2">
      <span>Estado</span>
      <Button
        variant="ghost"
        size="sm"
        onClick={column.getToggleGroupingHandler()}
        className="h-6 w-6 p-0"
      >
        {column.getIsGrouped() ? (
          <UnfoldVertical className="h-4 w-4" />
        ) : (
          <FoldVertical className="h-4 w-4" />
        )}
      </Button>
    </div>
  ),
  // ... cell definition
}
```

**Note:** Only add this to columns where grouping makes sense (e.g., status, role, category).

---

#### 3. Update Table Rendering Logic

**Files to modify:** `table-content.tsx` (shared component)

Replace the current flat row rendering with conditional logic:

```tsx
import { ChevronDown, ChevronRight } from "lucide-react";

{table.getRowModel().rows.map(row => {
  // Render grouped row (header)
  if (row.getIsGrouped()) {
    return (
      <TableRow 
        key={row.id} 
        className="bg-muted font-semibold hover:bg-muted"
      >
        <TableCell colSpan={columns.length}>
          <button
            onClick={row.getToggleExpandedHandler()}
            className="flex items-center gap-2"
            aria-label={row.getIsExpanded() ? "Collapse group" : "Expand group"}
          >
            {row.getIsExpanded() ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
            <span>
              {row.groupingValue} ({row.subRows.length})
            </span>
          </button>
        </TableCell>
      </TableRow>
    );
  }

  // Render normal row (with indentation if inside group)
  return (
    <TableRow 
      key={row.id}
      style={{ paddingLeft: `${row.depth * 2}rem` }}
    >
      {row.getVisibleCells().map(cell => (
        <TableCell key={cell.id}>
          {cell.getIsGrouped() ? (
            // Don't render the grouped cell content again
            null
          ) : cell.getIsAggregated() ? (
            // Render aggregated value (e.g., count, sum)
            flexRender(cell.column.columnDef.aggregatedCell ?? cell.column.columnDef.cell, cell.getContext())
          ) : (
            // Render normal cell
            flexRender(cell.column.columnDef.cell, cell.getContext())
          )}
        </TableCell>
      ))}
    </TableRow>
  );
})}
```

---

### Persistence Strategy

Row grouping state is **ephemeral by default** (resets on page reload). You have three options for persistence:

#### Option 1: No Persistence (Default)
- **Pros:** Simple, no extra code.
- **Cons:** User loses grouping on refresh.
- **Use case:** Grouping is a quick exploratory action.

#### Option 2: LocalStorage Persistence
Similar to `columnVisibility`, create a custom hook:

```tsx
// hooks/use-grouping-persistence.ts
export function useGroupingPersistence(key: string) {
  const [grouping, setGrouping] = useState<GroupingState>(() => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : [];
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(grouping));
  }, [grouping, key]);

  return [grouping, setGrouping] as const;
}

// Usage in clients-table.tsx
const [grouping, setGrouping] = useGroupingPersistence("clients-table-grouping");
```

**Pros:**
- Persists across sessions.
- User-specific (per browser).

**Cons:**
- Not synced across devices.
- Can become stale if column structure changes.

#### Option 3: URL Params (Not Recommended)
```tsx
// Using nuqs
const [grouping, setGrouping] = useQueryState("groupBy", {
  parse: (value) => value ? value.split(",") : [],
  serialize: (value) => value.join(","),
});
```

**Pros:**
- Shareable URLs with grouping applied.

**Cons:**
- Clutters URL.
- Conflicts with server-side filtering (grouping is client-side only).
- Not suitable for complex grouping (multiple levels).

---

### Recommended Approach

**Use LocalStorage** (Option 2) for the following reasons:
1. Consistent with existing `columnVisibility` pattern.
2. Doesn't pollute URL params.
3. Provides good UX (grouping persists across sessions).
4. Easy to implement with existing hook pattern.

---

### Limitations and Considerations

#### ⚠️ Server-Side Pagination + Grouping
- Grouping only works on **current page data** (client-side).
- If you have 1000 clients but show 10 per page, grouping will only group those 10.
- **Solution:** Either disable grouping for paginated tables, or clearly communicate this limitation to users.

#### ⚠️ Filtering + Grouping Interaction
- Filters apply **before** grouping.
- If a filter removes all rows from a group, the group header disappears.
- This is expected behavior but may confuse users.

#### ⚠️ Drag & Drop + Grouping

**Critical Conflicts:**

1. **Dragging Between Collapsed Groups**
   - **Problem:** If a group is collapsed, users cannot visually see where to drop items.
   - **Example:**
     ```
     ▶ Grupo "Activo" (collapsed)
     ▼ Grupo "Inactivo" (expanded)
       ├─ Cliente A ← User drags this
       └─ Cliente B
     
     ❌ Where does Cliente A go if dropped on collapsed "Activo"?
     ```
   - **Possible Solutions:**
     - Auto-expand on hover (requires complex hover detection).
     - Prevent drops on collapsed groups (confusing UX).
     - Disable DnD when grouping is active (loses valuable functionality).

2. **Group Membership After Drag**
   - **Problem:** Dragging a row to a different group's position doesn't automatically change its data.
   - **Example:**
     ```tsx
     // Before drag
     ▼ Activo (3)
       ├─ Cliente A (status: "Activo")
       └─ Cliente B (status: "Activo")
     ▼ Inactivo (1)
       └─ Cliente C (status: "Inactivo")
     
     // User drags Cliente A below Cliente C
     // What happens?
     
     Option 1 (Broken grouping):
     ▼ Activo (2) ← Count is wrong
       └─ Cliente B
     ▼ Inactivo (2)
       ├─ Cliente C
       └─ Cliente A ← Still has status: "Activo" (wrong group!)
     
     Option 2 (Auto-update status):
     ▼ Activo (1)
       └─ Cliente B
     ▼ Inactivo (2)
       ├─ Cliente C
       └─ Cliente A ← status changed to "Inactivo"
     
     ⚠️ Option 2 requires Server Action call on every drag!
     ```
   - **Technical Complexity:** Requires data mutation + server sync on drag → 10x more complex than simple reordering.

3. **Conflicting Sort Orders**
   - **Problem:** DnD creates a custom order, but grouping creates its own order (by group value).
   - **Example:**
     ```tsx
     // User manually orders via DnD: C, A, B
     // Then activates grouping by status
     // Result: Order changes to grouped order (A, B, C)
     // User's DnD order is lost!
     ```
   - **Solution:** Maintain two separate states (`dndOrder` and `grouping`) → Complex synchronization logic.

**Recommendation:** **Disable DnD when grouping is active**, or better yet, **don't implement grouping if DnD is essential**.

---

#### ⚠️ Server-Side Pagination + Grouping

**The Core Problem:** Grouping only works on **current page data** (client-side), not the entire dataset.

**Scenario:**
- Total dataset: 1000 clients (500 Activo, 500 Inactivo).
- Page size: 50 records.
- User enables grouping by "status".

**What the user sees:**

```
Page 1 (50 records):
▼ Activo (32)    ← Only 32 from this page, not 500 total
▼ Inactivo (18)

Page 2 (50 records):
▼ Activo (28)    ← Another "Activo" group? Confusing!
▼ Inactivo (22)

Page 3 (50 records):
▼ Activo (35)
▼ Inactivo (15)
```

**UX Problems:**
1. **Misleading Counts:** User sees "Activo (32)" but knows there are 500 active clients → Confusion.
2. **Fragmented Groups:** Same group appears on multiple pages → Defeats the purpose of grouping.
3. **No Global View:** User can't see total count per group across all pages.

**Solutions:**

| Solution | Complexity | Pros | Cons |
|:---|:---:|:---|:---|
| **Don't implement grouping** | ✅ None | Simple, no confusion | No grouping feature |
| **Server-side grouping** | 🔴 Very High | Correct counts, global view | Requires backend changes, nested pagination |
| **Disable pagination when grouping** | 🟡 Medium | Works for small datasets | Slow for 1000+ records |
| **Use filters/tabs instead** | 🟢 Low | Clear separation, server-side | Not true "grouping" |

**Recommended:** Use **filters or tabs** for categorical separation instead of grouping.

```tsx
// Instead of grouping, use tabs
<Tabs defaultValue="all">
  <TabsList>
    <TabsTrigger value="all">Todos (1000)</TabsTrigger>
    <TabsTrigger value="active">Activos (500)</TabsTrigger>
    <TabsTrigger value="inactive">Inactivos (500)</TabsTrigger>
  </TabsList>
  {/* Each tab shows paginated data for that category */}
</Tabs>
```

---

#### ⚠️ Rows Per Page Increase

**Scenario:** User changes from 6 to 50 records per page.

**Does grouping make sense now?**

| Rows Per Page | DnD Active | Grouping Useful? | Recommendation |
|:---:|:---:|:---:|:---|
| 6 | ✅ | ❌ | Too few rows, DnD conflicts |
| 50 | ✅ | ⚠️ | Grouping useful but DnD conflicts remain |
| 50 | ❌ | ⚠️ | Useful but pagination fragmentation issue |
| All (no pagination) | ❌ | ✅ | Grouping makes sense here |

**Key Insight:** Even with 50 rows, if **pagination is active**, grouping still suffers from fragmentation (groups split across pages).

**Best Practice:**
- If dataset is small enough (< 200 total records), allow "Show All" option → Enable grouping only when pagination is off.
- If dataset is large (> 500 records), use **server-side filters/tabs** instead of client-side grouping.

---

### Testing Checklist

Before deploying row grouping:
- [ ] Grouping toggle works in column headers.
- [ ] Expand/collapse works for grouped rows.
- [ ] Grouped rows display correct count.
- [ ] Indentation is visible for nested rows.
- [ ] Grouping state persists (if using LocalStorage).
- [ ] Filters work correctly with grouping.
- [ ] Sorting works correctly with grouping.
- [ ] Empty state displays when all rows are filtered out.
- [ ] Accessibility: keyboard navigation works for expand/collapse.
- [ ] No console errors or warnings.

---

### When to Implement Grouping

**Good Use Cases:**
- Large datasets where users need to organize data visually.
- Tables with clear categorical columns (status, type, role).
- Analytical dashboards where grouping aids in data exploration.

**Avoid Grouping When:**
- Table has < 20 rows (not worth the complexity).
- Data is already organized server-side (e.g., separate tabs per status).
- Users primarily search/filter rather than browse.

---

### Alternative: Visual Grouping Without TanStack

If full grouping is too complex, consider **visual grouping** with CSS:

```tsx
// Color-code rows by status instead of collapsing them
<TableRow 
  className={cn({
    "bg-green-50 dark:bg-green-950": client.status === "Activo",
    "bg-gray-50 dark:bg-gray-900": client.status === "Inactivo",
  })}
>
```

**Pros:**
- Zero implementation complexity.
- Works with pagination.
- No state management needed.

**Cons:**
- Less powerful than true grouping.
- Doesn't reduce visual clutter.

