"use client"

import { Table } from "@tanstack/react-table"
import { UserData } from "../../schemas"
import { UsersSearchFilter } from "./users-search-filter"
import { CreateUserDialog } from "../dialogs/create-user-dialog"

interface UsersTableToolbarProps {
  table: Table<UserData>
}

export function UsersTableToolbar({ table }: UsersTableToolbarProps) {
  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <UsersSearchFilter table={table} />
        <div className="flex items-center gap-2">
          <CreateUserDialog />
        </div>
      </div>
    </div>
  )
}
