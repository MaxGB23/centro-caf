"use client";

import * as React from "react";

import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";

import type { PackageDef } from "../../schemas";
import { columns } from "./package-defs-columns";
import { PackageDefsTableToolbar } from "./package-defs-table-toolbar";
import { CreatePackageDefDialog } from "../dialogs/create-package-def-dialog";

interface PackageDefsTableProps {
  data: PackageDef[];
}

export function PackageDefsTable({ data }: PackageDefsTableProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = React.useState(false);

  const handleOpenCreate = () => {
    setIsCreateDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <PackageDefsTableToolbar onOpenCreate={handleOpenCreate} />
      <SimpleDataTable
        data={data}
        columns={columns}
        emptyMessage="No hay tipos de paquetes definidos"
      />
      <CreatePackageDefDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
    </div>
  );
}
