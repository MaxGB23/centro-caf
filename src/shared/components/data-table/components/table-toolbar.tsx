"use client"

import { Table } from "@tanstack/react-table"
import { SearchFilter } from "./search-filter"
import { ColumnVisibilityDropdown } from "./column-visibility-dropdown"
import { CreateClientDialog } from "./create-client-dialog"
import { Client } from "../types"

interface TableToolbarProps {
  table: Table<Client>
  openCreateClient: boolean
  setOpenCreateClient: (open: boolean) => void
}

export function TableToolbar({ table, openCreateClient, setOpenCreateClient }: TableToolbarProps) {
  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <SearchFilter table={table} />
        <div className="flex items-center gap-2">
          <ColumnVisibilityDropdown table={table} />
          <CreateClientDialog open={openCreateClient} onOpenChange={setOpenCreateClient} />
        </div>
      </div>
    </div>
  )
}
