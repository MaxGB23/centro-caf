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

interface SearchFilterProps {
  table: Table<Client>
}

export function SearchFilter({ table }: SearchFilterProps) {
  const [search, setSearch] = useQueryState("search", {
    shallow: false, // Ensure server sees the update? Or client side replace? 'shallow: false' means standard navigation (runs loaders). 'shallow: true' means only URL update.
    // We want to trigger Server Components (fetching), so shallow: false is CORRECT (default is separate discussion, but for Next 14+ w/ NUQS, shallow: false triggers server components).
    // Actually NUQS default is often shallow: true. Let's be explicit: shallow: false to trigger RSC refresh.
    throttleMs: 500
  })
  const [status, setStatus] = useQueryState("status", { shallow: false })
  const [, setPage] = useQueryState("page", parseAsInteger.withOptions({ shallow: false }))

  const [localSearch, setLocalSearch] = useState(search || "")

  // Sync local state with URL state if it changes externally
  useEffect(() => {
    setLocalSearch(search || "")
  }, [search])

  const handleSearchChange = (value: string) => {
    setLocalSearch(value)
    // Debounce logic is handled by nuqs throttleMs or we can do it manually.
    // If throttleMs is set in useQueryState, setSearch is throttled.
    // But for "debounce" (wait until stop typing), we usually need custom effect or library.
    // Simple approach: just call setSearch and let throttle handle rate limiting, or use a timeout here.
    // Let's use simple timeout to avoid excessive URL updates while typing.
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== (search || "")) {
        setSearch(localSearch || null)
        setPage(1) // Reset to page 1 on search
      }
    }, 650)
    return () => clearTimeout(timer)
  }, [localSearch, search, setSearch, setPage])

  const handleStatusChange = (value: string) => {
    const newStatus = value === "all" ? null : value
    setStatus(newStatus)
    setPage(1) // Reset to page 1 on filter
  }

  const clearFilters = () => {
    setSearch(null)
    setStatus(null)
    setPage(1)
  }

  const hasFilters = !!search || !!status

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
