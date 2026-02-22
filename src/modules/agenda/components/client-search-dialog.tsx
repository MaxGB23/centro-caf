"use client";

import { useState, useTransition, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/dialog";
import { Input } from "@/core/ui/input";
import { searchClientsForAgenda } from "../actions/search-clients-for-agenda";
import { checkClientHasActivePackage } from "../actions/check-client-active-package";
import { Loader2, User } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { NoPackageDialog } from "./no-package-dialog";

interface ClientSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDateStr: string | null;
  selectedTimeStr: string | null;
  onSelectClient?: (client: { id: string; name: string }, packageId: string, packageName: string) => void;
}

export function ClientSearchDialog({ open, onOpenChange, selectedDateStr, selectedTimeStr, onSelectClient }: ClientSearchDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 500);
  const [results, setResults] = useState<{ id: string; name: string }[]>([]);
  const [checkingClientId, setCheckingClientId] = useState<string | null>(null);

  // State for the contextual no-package dialog
  const [noPackageData, setNoPackageData] = useState<{
    clientId: string;
    clientName: string;
    reason: "NO_PACKAGE" | "PACKAGE_FULL";
  } | null>(null);

  // Declarative Loading State (El truco limpio)
  const isSearching = (query.length >= 2 && query !== debouncedQuery) || isPending;

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      setCheckingClientId(null);
      setNoPackageData(null);
    }
  }, [open]);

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

  const handleSelectClient = (client: { id: string; name: string }) => {
    if (checkingClientId) return;

    setCheckingClientId(client.id);
    startTransition(async () => {
      const result = await checkClientHasActivePackage(client.id);

      if (result.hasPackage && onSelectClient) {
        // Has an available package → open Express Dialog
        onOpenChange(false);
        onSelectClient(client, result.packageId, result.packageName);
      } else if (!result.hasPackage) {
        // No package or package full → show contextual dialog instead of raw redirect
        setNoPackageData({
          clientId: client.id,
          clientName: client.name,
          reason: result.reason,
        });
      }

      setCheckingClientId(null);
    });
  };

  return (
    <>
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
                <ul className="flex flex-col w-full p-1 transition-opacity" style={{ opacity: checkingClientId ? 0.6 : 1 }}>
                  {results.map((client) => {
                    const isCheckingThis = checkingClientId === client.id;

                    return (
                      <li
                        key={client.id}
                        onClick={() => handleSelectClient(client)}
                        className={`flex items-center cursor-pointer text-sm px-3 py-2 rounded-sm font-medium transition-colors ${isCheckingThis ? "bg-muted" : "hover:bg-muted"
                          }`}
                      >
                        {isCheckingThis ? (
                          <Loader2 className="size-4 mr-2 text-primary animate-spin" />
                        ) : (
                          <User className="size-4 mr-2 text-blue-600 dark:text-blue-300" />
                        )}

                        <span className="flex-1">{client.name}</span>

                        {isCheckingThis && (
                          <span className="text-[10px] text-muted-foreground ml-2 animate-pulse">Verificando paquetes...</span>
                        )}
                      </li>
                    );
                  })}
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

      {/* Contextual dialog when client has no available package */}
      {noPackageData && (
        <NoPackageDialog
          open={!!noPackageData}
          onOpenChange={(isOpen) => {
            if (!isOpen) setNoPackageData(null);
          }}
          clientId={noPackageData.clientId}
          clientName={noPackageData.clientName}
          reason={noPackageData.reason}
          selectedDateStr={selectedDateStr}
          selectedTimeStr={selectedTimeStr}
        />
      )}
    </>
  );
}
