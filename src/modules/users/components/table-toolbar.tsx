"use client"

import { Table } from "@tanstack/react-table"
import { IconSearch, IconFilter, IconX } from "@tabler/icons-react"
import { Input } from "@/core/ui/input"
import { Button } from "@/core/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select"
import { useQueryStates } from "nuqs"
import { usersSearchParams } from "@/shared/lib/searchparams"
import { UserData } from "./columns"
import { useEffect, useState } from "react"
import { UserDialog } from "./user-dialog"

interface TableToolbarProps {
  table: Table<UserData>
}

export function TableToolbar({ table }: TableToolbarProps) {
  const [queryParams, setQueryParams] = useQueryStates(usersSearchParams, {
    shallow: false,
  })

  const { search, role } = queryParams
  const [localSearch, setLocalSearch] = useState(search || "")

  useEffect(() => {
    setLocalSearch(search || "")
  }, [search])

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmedSearch = localSearch.trim()
      if (trimmedSearch !== (search || "")) {
        setQueryParams({
          search: trimmedSearch || null,
          page: 1,
        })
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [localSearch, search, setQueryParams])

  const handleRoleChange = (value: string) => {
    setQueryParams({
      role: value as any,
      page: 1,
    })
  }

  const clearFilters = () => {
    setQueryParams({
      search: "",
      role: "all",
      page: 1,
    })
  }

  const hasFilters = (search && search.trim() !== "") || (role && role !== "all")

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <div className="flex flex-1 items-center space-x-2">
          <div className="relative max-w-sm flex-1">
            <IconSearch className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar usuarios"
              value={localSearch}
              onChange={(event) => setLocalSearch(event.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Select value={role || "all"} onValueChange={handleRoleChange}>
              <SelectTrigger className="lg:w-[130px]">
                <IconFilter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="Admin">Admin</SelectItem>
                <SelectItem value="Editor">Editor</SelectItem>
                <SelectItem value="Viewer">Viewer</SelectItem>
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button
                variant="outline"
                onClick={clearFilters}
                className="h-8 px-2 lg:px-3"
              >
                <IconX className="h-4 w-4" />
                <span className="hidden lg:inline ml-2">Limpiar</span>
              </Button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <UserDialog />
        </div>
      </div>
    </div>
  )
}
