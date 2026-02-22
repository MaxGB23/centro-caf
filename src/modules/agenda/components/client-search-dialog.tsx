"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/dialog";
import { Input } from "@/core/ui/input";
import { searchClientsForAgenda } from "../actions/search-clients-for-agenda";
import { Loader2, User } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

interface ClientSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDateStr: string | null;
  selectedTimeStr: string | null;
}

export function ClientSearchDialog({ open, onOpenChange, selectedDateStr, selectedTimeStr }: ClientSearchDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 500);
  const [results, setResults] = useState<{ id: string; name: string }[]>([]);

  // Declarative Loading State (El truco limpio)
  const isSearching = (query.length >= 2 && query !== debouncedQuery) || isPending;

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      return;
    }

    startTransition(async () => {
      const clients = await searchClientsForAgenda(debouncedQuery);
      setResults(clients);
    });
  }, [debouncedQuery]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);

    // Limpieza rápida si el usuario borra todo antes del debounce
    if (value.length < 2) {
      setResults([]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Buscar cliente</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <Input
            placeholder="Buscar por nombre"
            type="search"
            value={query}
            onChange={handleSearch}
            autoFocus
          />

          <div className="min-h-[150px] max-h-[300px] overflow-y-auto border rounded-md">
            {isSearching ? (
              <div className="p-8 flex flex-col items-center justify-center text-sm text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin mb-2" />
                Buscando...
              </div>
            ) : query.length > 0 && results.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No se encontraron clientes.
              </div>
            ) : results.length > 0 ? (
              <ul className="flex flex-col w-full p-1">
                {results.map((client) => (
                  <Link
                    key={client.id}
                    href={`/dashboard/cliente/${client.id}?action=new-session&date=${selectedDateStr}&time=${selectedTimeStr}`}
                    onClick={() => onOpenChange(false)}
                    prefetch={false}
                    className="flex items-center cursor-pointer text-sm px-3 py-2 rounded-sm hover:bg-muted font-medium transition-colors"
                  >
                    <User className="size-4 mr-2 text-blue-600 dark:text-blue-300" /> {client.name}
                  </Link>
                ))}
              </ul>
            ) : (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Escribe el nombre del cliente para buscar
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
