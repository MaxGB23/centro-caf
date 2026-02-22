"use client";

import * as React from "react";
import { Plus } from "lucide-react";

import { Button } from "@/core/ui/button";
import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";

import type { PackageDefinitionPrisma } from "../../schemas";
import { columns } from "./package-defs-columns";
import { CreatePackageDefDialog } from "../dialogs/create-package-def-dialog";

interface PackageDefsTableProps {
  data: PackageDefinitionPrisma[];
}

export function PackageDefsTable({ data }: PackageDefsTableProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = React.useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row items-center justify-between">
        <h2 className=" font-semibold">
          Seguir el formato "S-N" para los códigos de paquetes, por ejemplo: S10.
        </h2>
        <Button className="w-full sm:w-auto" onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="mr-2 h-4 " />
          Nuevo Paquete
        </Button>
      </div>

      <SimpleDataTable
        columns={columns}
        data={data}
        emptyMessage="No hay paquetes definidos."
        showBorder={true}
      />

      <CreatePackageDefDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
    </div>
  );
}
