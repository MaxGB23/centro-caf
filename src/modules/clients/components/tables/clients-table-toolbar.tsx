"use client"

import { Table } from "@tanstack/react-table"
import { ClientsSearchFilter } from "./clients-search-filter"
import { ColumnVisibilityDropdown } from "@/shared/components/data-table/components/column-visibility-dropdown"
import { CreateClientDialog } from "../dialogs/create-client-dialog"
import { Client } from "../../schemas"

interface ClientsTableToolbarProps {
  table: Table<Client>
  openCreateClient: boolean
  setOpenCreateClient: (open: boolean) => void
}

export function ClientsTableToolbar({ table, openCreateClient, setOpenCreateClient }: ClientsTableToolbarProps) {
  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <ClientsSearchFilter table={table} />
        <div className="flex items-center gap-2">
          {/* Note: ColumnVisibilityDropdown is generic and accepts Table<T> */}
          <ColumnVisibilityDropdown table={table} />
          <CreateClientDialog open={openCreateClient} onOpenChange={setOpenCreateClient} />
        </div>
      </div>
    </div>
  )
}
