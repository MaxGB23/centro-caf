
"use client"

import * as React from "react"
import {
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table"
import { useQueryStates } from "nuqs"
import { usersSearchParams } from "@/shared/lib/searchparams"
import { columns, UserData } from "./columns"
import { TableToolbar } from "./table-toolbar"
import { TableContent } from "./table-content"
import { PaginationControls } from "./pagination-controls"
import { Tabs, TabsContent } from "@/core/ui/tabs"

interface UsersTableProps {
  initialData: UserData[]
  totalCount: number
  pageCount: number
}

export function UsersTable({ initialData, totalCount, pageCount }: UsersTableProps) {
  const [data, setData] = React.useState(() => initialData)

  React.useEffect(() => {
    setData(initialData)
  }, [initialData])

  // NUQS State
  const [queryParams, setQueryParams] = useQueryStates(usersSearchParams, {
    shallow: false,
  })

  const { page, pageSize, search, role } = queryParams

  const setPage = (newPage: number) => setQueryParams({ page: Math.max(1, newPage) })
  const setPageSize = (newPageSize: number) => setQueryParams({ pageSize: Math.max(1, newPageSize) })

  // Derived state for table
  const pagination = React.useMemo(
    () => ({
      pageIndex: page - 1,
      pageSize,
    }),
    [page, pageSize]
  )

  const columnFilters = React.useMemo(() => {
    const filters = []
    if (search.trim()) filters.push({ id: "name", value: search.trim() })
    if (role && role !== "all") filters.push({ id: "role", value: role })
    return filters
  }, [search, role])

  const [sorting, setSorting] = React.useState<SortingState>([])

  const table = useReactTable({
    data,
    columns,
    pageCount: pageCount,
    state: {
      sorting,
      columnFilters,
      pagination,
    },
    onSortingChange: setSorting,
    manualPagination: true,
    manualFiltering: true,
    onPaginationChange: (updater) => {
      if (typeof updater === "function") {
        const newState = updater({
          pageIndex: page - 1,
          pageSize,
        })
        setPage(newState.pageIndex + 1)
        setPageSize(newState.pageSize)
      } else {
        setPage(updater.pageIndex + 1)
        setPageSize(updater.pageSize)
      }
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  return (
    <Tabs defaultValue="all" className="w-full flex-col justify-start gap-6">
      <TableToolbar table={table} />
      <TabsContent
        value="all"
        className="relative flex flex-col gap-4 overflow-auto px-4 lg:px-6"
      >
        <TableContent table={table} columns={columns} />
        <PaginationControls table={table} />
      </TabsContent>
    </Tabs>
  )
}
