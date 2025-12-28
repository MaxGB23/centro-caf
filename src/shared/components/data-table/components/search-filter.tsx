import { useEffect, useState } from "react"
import { useQueryState, parseAsInteger } from "nuqs"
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
import { Client } from "../types"

import { useQueryStates } from "nuqs"
import { dashboardSearchParams } from "@/shared/lib/searchparams"

interface SearchFilterProps {
  table: Table<Client>
}

export function SearchFilter({ table }: SearchFilterProps) {
  // NUQS State - Using shared robust parsers
  const [queryParams, setQueryParams] = useQueryStates(dashboardSearchParams, {
    shallow: false, // 🎯 Triggers server re-render on changes
  });

  const { search, status } = queryParams;
  const [localSearch, setLocalSearch] = useState(search || "")

  // Sync local state with URL state if it changes externally
  useEffect(() => {
    setLocalSearch(search || "")
  }, [search])

  const handleSearchChange = (value: string) => {
    setLocalSearch(value)
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      // 🎯 Sanitize and update URL robustly
      const trimmedSearch = localSearch.trim();
      if (trimmedSearch !== (search || "")) {
        setQueryParams({
          search: trimmedSearch || null,
          page: 1 // Reset to page 1 on search
        })
      }
    }, 650)
    return () => clearTimeout(timer)
  }, [localSearch, search, setQueryParams])

  const handleStatusChange = (value: string) => {
    // 🎯 Robust status update with type safety
    setQueryParams({
      status: value as any, // Cast to any to satisfy Zod enum type from parser
      page: 1 // Reset to page 1 on filter
    })
  }

  const clearFilters = () => {
    setQueryParams({
      search: '',
      status: 'all',
      page: 1
    })
  }

  // 🎯 hasFilters is true only if values are different from defaults
  const hasFilters = (search && search.trim() !== '') || (status && status !== 'all')

  return (
    <div className="flex flex-1 items-center space-x-2">
      <div className="relative max-w-sm flex-1">
        <IconSearch className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar clientes..."
          value={localSearch}
          onChange={(event) => handleSearchChange(event.target.value)}
          className="pl-9"
        />
      </div>
      {/* We check column existence just to be safe, though filters are now detached from table model mostly */}
      {table.getColumn("estatusCliente") && (
        <div className="flex items-center space-x-2">
          <Select
            value={status || "all"}
            onValueChange={handleStatusChange}
          >
            <SelectTrigger className="w-[180px]">
              <IconFilter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filtrar por estatus" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="Activo">Cliente Activo</SelectItem>
              <SelectItem value="Inactivo">Cliente Inactivo</SelectItem>
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button
              variant="ghost"
              onClick={clearFilters}
              className="h-8 px-2 lg:px-3"
            >
              <IconX className="h-4 w-4" />
              <span className="hidden lg:inline ml-2 ">Limpiar filtros</span>
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
