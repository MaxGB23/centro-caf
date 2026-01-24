"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";
import { formatCurrency } from "@/shared/utils/format";
import type { PackageDef } from "../../schemas";
import { DeletePackageDefDialog } from "../dialogs/delete-package-def-dialog";
import { UpdatePackageDefDialog } from "../dialogs/update-package-def-dialog";

export const columns: ColumnDef<PackageDef>[] = [
  {
    accessorKey: "id",
    header: "Código",
    cell: ({ row }) => (
      <Badge variant="outline" className="font-mono">
        {row.getValue("id")}
      </Badge>
    ),
  },
  {
    accessorKey: "name",
    header: "Nombre",
  },
  {
    accessorKey: "sessions",
    header: () => <div className="text-center">Sesiones</div>,
    cell: ({ row }) => (
      <div className="text-center font-medium">{row.getValue("sessions")}</div>
    ),
  },
  {
    accessorKey: "price",
    header: "Costo",
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("price"));
      return <div className="font-medium">{formatCurrency(amount)}</div>;
    },
  },
  {
    accessorKey: "status",
    header: "Estatus",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      return (
        <Badge variant={status === "Activo" ? "default" : "secondary"}>
          {status}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row }) => {
      const packageDef = row.original;
      const [showUpdateDialog, setShowUpdateDialog] = useState(false);
      const [showDeleteDialog, setShowDeleteDialog] = useState(false);

      return (
        <>
          <UpdatePackageDefDialog
            open={showUpdateDialog}
            onOpenChange={setShowUpdateDialog}
            packageDef={packageDef}
          />
          <DeletePackageDefDialog
            open={showDeleteDialog}
            onOpenChange={setShowDeleteDialog}
            packageDef={packageDef}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Abrir menú</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Acciones</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => setShowUpdateDialog(true)}
                className="cursor-pointer"
              >
                <Pencil className="mr-2 h-4 w-4" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setShowDeleteDialog(true)}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      );
    },
  },
];
