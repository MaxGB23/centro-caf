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
import { useQueryStates } from "nuqs"
import { Tabs, TabsContent } from "@/core/ui/tabs"
import { dashboardSearchParams } from "@/shared/lib/searchparams"
import { Client } from "./types"
import { columns } from "./columns"
import { TableToolbar } from "./components/table-toolbar"
import { TableContent } from "./components/table-content"
import { PaginationControls } from "./components/pagination-controls"
import { useColumnVisibilityPersistence } from "./hooks/use-table-persistence"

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

  // NUQS State - Using shared robust parsers
  const [queryParams, setQueryParams] = useQueryStates(dashboardSearchParams, {
    shallow: false, // 🎯 Triggers server re-render on changes
  });

  const { page, pageSize, search, status } = queryParams;

  // Helpers to update specific params while maintaining robust values
  const setPage = (newPage: number) => setQueryParams({ page: Math.max(1, newPage) });
  const setPageSize = (newPageSize: number) => setQueryParams({ pageSize: Math.max(1, newPageSize) });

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
    if (search.trim()) filters.push({ id: "nombre", value: search.trim() })
    if (status) filters.push({ id: "estatusCliente", value: status })
    return filters
  }, [search, status])

  const [rowSelection, setRowSelection] = React.useState({})
  // const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [columnVisibility, setColumnVisibility] = useColumnVisibilityPersistence("clients-table-columns", {})

  const [sorting, setSorting] = React.useState<SortingState>([])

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
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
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
