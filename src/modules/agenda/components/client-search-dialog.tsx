"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/dialog";
import { Input } from "@/core/ui/input";
import { searchClientsForAgenda } from "../actions/search-clients-for-agenda";
import { Loader2 } from "lucide-react";

interface ClientSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDateStr: string | null;
  selectedTimeStr: string | null;
}

export function ClientSearchDialog({ open, onOpenChange, selectedDateStr, selectedTimeStr }: ClientSearchDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ id: string; name: string }[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    if (value.length < 2) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    startTransition(async () => {
      const clients = await searchClientsForAgenda(value);
      setResults(clients);
      setIsSearching(false);
    });
  };

  const handleSelect = (clientId: string) => {
    onOpenChange(false);
    // Deep Linking to client profile with date/time pre-filled
    router.push(`/dashboard/cliente/${clientId}?action=new-session&date=${selectedDateStr}&time=${selectedTimeStr}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Buscar cliente</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <Input
            placeholder="Buscar por nombre..."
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
                  <li
                    key={client.id}
                    onClick={() => handleSelect(client.id)}
                    className="cursor-pointer text-sm px-3 py-2 rounded-sm hover:bg-muted font-medium transition-colors"
                  >
                    {client.name}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Escribe al menos 2 letras para buscar
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
