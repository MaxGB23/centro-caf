"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/core/ui/button";
import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";

import type { PackageDefinitionPrisma } from "../../schemas";
import { CreatePackageDefDialog } from "../dialogs/create-package-def-dialog";
import { columns } from "./packages-def-columns";

interface PackagesDefTableProps {
  data: PackageDefinitionPrisma[];
}

export function PackagesDefTable({ data }: PackagesDefTableProps) {
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight">
          Listado de Paquetes
        </h2>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Paquete
        </Button>
      </div>

      <SimpleDataTable
        data={data}
        columns={columns}
        emptyMessage="No hay paquetes definidos."
        showBorder={true}
      />

      <CreatePackageDefDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
      />
    </div>
  );
}
