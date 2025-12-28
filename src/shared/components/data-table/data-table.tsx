"use client"

import * as React from "react"
import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { arrayMove } from "@dnd-kit/sortable"
import {
  ColumnFiltersState,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table"
import { Tabs, TabsContent } from "@/core/ui/tabs"
import { Client } from "./types"
import { columns } from "./columns"
import { TableToolbar } from "./components/table-toolbar"
import { TableContent } from "./components/table-content"
import { PaginationControls } from "./components/pagination-controls"

import { useQueryState, parseAsInteger } from "nuqs"

// ... imports

export function DataTable({
  data: initialData,
  pageCount,
  totalCount,
}: {
  data: Client[]
  pageCount: number
  totalCount: number
}) {
  const [data, setData] = React.useState(() => initialData)

  React.useEffect(() => {
    setData(initialData)
  }, [initialData])

  // NUQS State
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1).withOptions({ shallow: false }))
  const [pageSize, setPageSize] = useQueryState("pageSize", parseAsInteger.withDefault(6).withOptions({ shallow: false }))
  const [search] = useQueryState("search", { shallow: false })
  const [status] = useQueryState("status", { shallow: false })

  // Derived state for table
  const pagination = React.useMemo(
    () => ({
      pageIndex: page - 1,
      pageSize,
    }),
    [page, pageSize]
  )

  const columnFilters = React.useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = []
    if (search) filters.push({ id: "nombre", value: search })
    if (status) filters.push({ id: "estatusCliente", value: status })
    return filters
  }, [search, status])

  const [rowSelection, setRowSelection] = React.useState({})
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [sorting, setSorting] = React.useState<SortingState>([])

  // We invoke the hooks but rely on URL state effectively
  // setColumnFilters is technically not used directly if we use URL, 
  // but the table might call it if we don't override onColumnFiltersChange.
  // We can just ignore internal table updates to filters if we want strict URL control,
  // OR we implement onColumnFiltersChange to update URL.
  // Given SearchFilter calls setFilterValue directly, we should wire that up.
  // But SearchFilter is a child.
  // Better approach: Let SearchFilter update URL directly.
  // Here we just feed the state.

  const [openCreateClient, setOpenCreateClient] = React.useState(false)

  const sortableId = React.useId()
  const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {})
  )

  const dataIds = React.useMemo<UniqueIdentifier[]>(
    () => data?.map(({ id }) => id) || [],
    [data]
  )

  const table = useReactTable({
    data,
    columns,
    pageCount: pageCount, // Server-side page count
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row.id.toString(),
    enableRowSelection: true,
    manualPagination: true,
    manualFiltering: true, // Server-side filtering
    // manualSorting: true, // We are not doing server sorting yet in query, keep client sorting for visible page? Or disable?
    // Query does not support sort params yet. Keep request scope: "Search, Filters, Pagination".
    // Client sorting on current page data is acceptable or standard for partial implementations.
    // But usually you want full server sort.
    // For now, let's stick to scope.
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    // Override pagination change to sync with URL
    onPaginationChange: (updater) => {
      if (typeof updater === 'function') {
        const newState = updater({
          pageIndex: page - 1,
          pageSize,
        });
        setPage(newState.pageIndex + 1);
        setPageSize(newState.pageSize);
      } else {
        setPage(updater.pageIndex + 1);
        setPageSize(updater.pageSize);
      }
    },
    // We don't wire onColumnFiltersChange because SearchFilter will be updated to use NUQS directly.
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(), // Still needed? If manualFiltering is true, this is skipped for rows but maybe used for facets?
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (active && over && active.id !== over.id) {
      setData((data) => {
        const oldIndex = dataIds.indexOf(active.id)
        const newIndex = dataIds.indexOf(over.id)
        return arrayMove(data, oldIndex, newIndex)
      })
    }
  }

  return (
    <Tabs
      defaultValue="outline"
      className="w-full flex-col justify-start gap-6"
    >
      <TableToolbar
        table={table}
        openCreateClient={openCreateClient}
        setOpenCreateClient={setOpenCreateClient}
      />
      <TabsContent
        value="outline"
        className="relative flex flex-col gap-4 overflow-auto px-4 lg:px-6"
      >
        <TableContent
          table={table}
          columns={columns}
          dataIds={dataIds}
          handleDragEnd={handleDragEnd}
          sensors={sensors}
          sortableId={sortableId}
        />
        <PaginationControls table={table} />
      </TabsContent>
      <TabsContent
        value="past-performance"
        className="flex flex-col px-4 lg:px-6"
      >
        <div className="aspect-video w-full flex-1 rounded-lg border border-dashed"></div>
      </TabsContent>
      <TabsContent value="key-personnel" className="flex flex-col px-4 lg:px-6">
        <div className="aspect-video w-full flex-1 rounded-lg border border-dashed"></div>
      </TabsContent>
      <TabsContent
        value="focus-documents"
        className="flex flex-col px-4 lg:px-6"
      >
        <div className="aspect-video w-full flex-1 rounded-lg border border-dashed"></div>
      </TabsContent>
    </Tabs>
  )
}
