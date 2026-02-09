"use client";

import { useState } from "react";
import { MoreHorizontal, Pencil, Power, PowerOff } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";
import type { PackageDef } from "../../schemas";
import { EditPackageDefDialog } from "../dialogs/edit-package-def-dialog";
import { ArchiveConfirmDialog } from "../dialogs/archive-confirm-dialog";

interface PackageDefActionsProps {
  pkg: PackageDef;
}

export function PackageDefActions({ pkg }: PackageDefActionsProps) {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);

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
          <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setShowArchiveDialog(true)}
            className={pkg.status === "Activo" ? "text-destructive" : "text-green-600"}
          >
            {pkg.status === "Activo" ? (
              <>
                <PowerOff className="mr-2 h-4 w-4" />
                Desactivar
              </>
            ) : (
              <>
                <Power className="mr-2 h-4 w-4" />
                Activar
              </>
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditPackageDefDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        pkg={pkg}
      />

      <ArchiveConfirmDialog
        open={showArchiveDialog}
        onOpenChange={setShowArchiveDialog}
        pkg={pkg}
      />
    </div>
  );
}
