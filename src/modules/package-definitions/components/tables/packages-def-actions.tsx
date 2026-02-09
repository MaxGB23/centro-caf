"use client";

import { Edit, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";

import { DeletePackageDefDialog } from "../dialogs/delete-package-def-dialog";
import { EditPackageDefDialog } from "../dialogs/edit-package-def-dialog";
import { PackageDef } from "../../schemas";

interface PackageDefActionsProps {
  packageDef: PackageDef;
}

export function PackageDefActions({ packageDef }: PackageDefActionsProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  return (
    <div className="text-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Abrir menú</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
            <Edit className="mr-2 h-4 w-4 text-blue-500 dark:text-blue-300" />
            Editar paquete
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setIsDeleteDialogOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
            Eliminar paquete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditPackageDefDialog
        pkg={packageDef}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
      />

      <DeletePackageDefDialog
        packageDef={packageDef}
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      />
    </div>
  );
}
