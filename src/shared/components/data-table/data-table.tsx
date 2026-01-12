"use client"

import * as React from "react"
import { ColumnDef, Table as TanStackTable } from "@tanstack/react-table"
import { DragEndEvent, UniqueIdentifier, SensorDescriptor } from "@dnd-kit/core"
import { TableContent } from "./components/table-content"
import { PaginationControls } from "./components/pagination-controls"

interface DataTableProps<TData, TValue> {
  table: TanStackTable<TData>
  columns: ColumnDef<TData, TValue>[]
  dataIds: UniqueIdentifier[]
  handleDragEnd: (event: DragEndEvent) => void
  sensors: SensorDescriptor<any>[]
  sortableId: string
}

export function DataTable<TData, TValue>({
  table,
  columns,
  dataIds,
  handleDragEnd,
  sensors,
  sortableId,
}: DataTableProps<TData, TValue>) {
  return (
    <div className="flex flex-col gap-4">
      <TableContent
        table={table}
        columns={columns}
        dataIds={dataIds}
        handleDragEnd={handleDragEnd}
        sensors={sensors}
        sortableId={sortableId}
      />
      <PaginationControls table={table} />
    </div>
  )
}
