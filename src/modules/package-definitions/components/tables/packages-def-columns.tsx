"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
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
import { IconCircleCheckFilled, IconXboxXFilled } from "@tabler/icons-react";

export const columns: ColumnDef<PackageDef>[] = [
  {
    accessorKey: "id",
    header: "Código",
    cell: ({ row }) => (
      <Badge variant="outline" className="font-sans p-4 py-2">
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
    header: "Sesiones",
    cell: ({ row }) => (
      <div className="pl-4">{row.getValue("sessions")}</div>
    ),
  },
  {
    accessorKey: "price",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc" || !column.getIsSorted())}
        className="p-0! hover:text-blue-600 dark:hover:text-blue-300"
      >
        Costo
        <ArrowUpDown />
      </Button>
    ),
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("price"));
      return <div className="font-medium">{formatCurrency(amount)}</div>;
    },
  },
  {
    accessorKey: "status",
    header: () => <div className="text-center">Estatus</div>,
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      return (
        <div className="text-center">
          {status === "Activo" && (
            <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
              <IconCircleCheckFilled className="text-green-500 dark:text-emerald-400" />
              Activo
            </Badge>
          )}
          {status === "Inactivo" && (
            <Badge
              variant="outline"
              className="gap-1.5 p-4 py-2 text-sm text-foreground bg-neutral-50/50 dark:bg-neutral-900/50 dark:text-white"
            >
              < IconXboxXFilled className="text-destructive dark:text-pink-400" />
              Inactivo
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    header: () => <div className="text-center">Acciones</div>,
    cell: ({ row }) => {
      const packageDef = row.original;
      const [showUpdateDialog, setShowUpdateDialog] = useState(false);
      const [showDeleteDialog, setShowDeleteDialog] = useState(false);

      return (
        <div className="text-center">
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
        </div>
      );
    },
  },
];
