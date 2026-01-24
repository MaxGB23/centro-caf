"use client";

import type { Table } from "@tanstack/react-table";
import { useState } from "react";
import type { UserData } from "../../schemas";
import { CreateUserDialog } from "../dialogs/create-user-dialog";
import { UsersSearchFilter } from "./users-search-filter";

interface UsersTableToolbarProps {
  table: Table<UserData>;
}

export function UsersTableToolbar({ table }: UsersTableToolbarProps) {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <UsersSearchFilter table={table} />
        <div className="flex items-center gap-2">
          <CreateUserDialog
            open={createDialogOpen}
            onOpenChange={setCreateDialogOpen}
          />
        </div>
      </div>
    </div>
  );
}
