"use client";

import { useState } from "react";
import { Edit, MoreHorizontal, Power, PowerOff, Trash2 } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";
import type { PackageDefinitionPrisma } from "../../schemas";
import { EditPackageDefDialog } from "../dialogs/edit-package-def-dialog";
import { ArchiveConfirmDialog } from "../dialogs/archive-confirm-dialog";
import { DeletePackageDefDialog } from "../dialogs/delete-package-def-dialog";

interface PackageDefActionsProps {
  pkg: PackageDefinitionPrisma;
}

export function PackageDefActions({ pkg }: PackageDefActionsProps) {
  const [isEditDialog, setIsEditDialog] = useState(false);
  const [isArchiveDialog, setIsArchiveDialog] = useState(false);
  const [isDeleteDialog, setIsDeleteDialog] = useState(false);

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
          <DropdownMenuItem onClick={() => setIsEditDialog(true)}>
            <Edit className="mr-2 h-4 w-4 text-blue-500 dark:text-blue-300" />
            Editar
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => setIsArchiveDialog(true)}
          >
            {pkg.status === "Activo" ? (
              <>
                <PowerOff className="mr-2 h-4 w-4 text-destructive dark:brightness-125" />
                Desactivar
              </>
            ) : (
              <>
                <Power className="mr-2 h-4 w-4 text-green-600 dark:text-green-300 " />
                Activar
              </>
            )}
          </DropdownMenuItem>

          <DropdownMenuItem
            className="text-destructive focus:text-destructive dark:brightness-125"
            onClick={() => setIsDeleteDialog(true)}
          >
            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditPackageDefDialog
        open={isEditDialog}
        onOpenChange={setIsEditDialog}
        pkg={pkg}
      />

      <ArchiveConfirmDialog
        open={isArchiveDialog}
        onOpenChange={setIsArchiveDialog}
        pkg={pkg}
      />

      <DeletePackageDefDialog
        open={isDeleteDialog}
        onOpenChange={setIsDeleteDialog}
        packageDef={pkg}
      />
    </div>
  );
}
