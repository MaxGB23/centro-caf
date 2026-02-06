"use client";

import type { Table } from "@tanstack/react-table";
import { ColumnVisibilityDropdown } from "@/shared/components/data-table/components/column-visibility-dropdown";
import type { ClientTableRow } from "../../schemas";
import { CreateClientDialog } from "../dialogs/create-client-dialog";
import { ClientsSearchFilter } from "./clients-search-filter";

interface ClientsTableToolbarProps {
  table: Table<ClientTableRow>;
  isCreateClientOpen: boolean;
  setIsCreateClientOpen: (open: boolean) => void;
}

export function ClientsTableToolbar({
  table,
  isCreateClientOpen,
  setIsCreateClientOpen,
}: ClientsTableToolbarProps) {
  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <ClientsSearchFilter table={table} />
        <div className="flex items-center gap-2">
          {/* Note: ColumnVisibilityDropdown is generic and accepts Table<T> */}
          <ColumnVisibilityDropdown table={table} />
          <CreateClientDialog
            open={isCreateClientOpen}
            onOpenChange={setIsCreateClientOpen}
          />
        </div>
      </div>
    </div>
  );
}
