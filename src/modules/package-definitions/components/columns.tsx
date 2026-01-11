"use client";

import { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";
import { Badge } from "@/core/ui/badge";

import { PackageDefinitionDialog } from "./package-definition-dialog";
import { deletePackageDefinition } from "../actions";

import { DeleteConfirmDialog } from "@/shared/components/delete-confirm-dialog";
import { IconCircleCheckFilled, IconCircleXFilled } from "@tabler/icons-react";

export type PackageDefinitionData = {
  id: string;
  name: string;
  price: number;
  sessions: number;
  isActive: boolean;
  createdAt: Date;
};

export const columns: ColumnDef<PackageDefinitionData>[] = [
  {
    accessorKey: "id",
    header: "ID (Código)",
    cell: ({ row }) => {
      return <span className="font-medium">{row.getValue("id")}</span>;
    },
  },
  {
    accessorKey: "name",
    header: "Nombre",
  },
  {
    accessorKey: "sessions",
    header: "Sesiones",
    cell: ({ row }) => {
      const sessions = row.getValue("sessions") as number;
      return <span>{sessions} {sessions === 1 ? "sesión" : "sesiones"}</span>;
    },
  },
  {
    accessorKey: "price",
    header: "Precio",
    cell: ({ row }) => {
      const price = row.getValue("price") as number;
      return <span>${price.toLocaleString()}</span>;
    },
  },
  {
    accessorKey: "isActive",
    header: "Estado",
    cell: ({ row }) => {
      const isActive = row.getValue("isActive") as boolean;
      return (
        <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
          {isActive ? (
            <IconCircleCheckFilled className="text-green-500 dark:text-emerald-400" />
          ) : (
            <IconCircleXFilled className="text-red-500 dark:text-red-400" />
          )}
          {isActive ? "Activo" : "Inactivo"}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row }) => {
      const packageDef = row.original;
      return <ActionCell packageDef={packageDef} />;
    },
  },
];

function ActionCell({ packageDef }: { packageDef: PackageDefinitionData }) {
  const [openEdit, setOpenEdit] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deletePackageDefinition(packageDef.id);
      if (result.success) {
        toast.success("Paquete eliminado");
        setOpenDelete(false);
      } else {
        toast.error("Error al eliminar el paquete");
      }
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0 ml-4">
            <span className="sr-only">Abrir menú</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setOpenEdit(true)}>
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setOpenDelete(true)}
            className="text-destructive focus:text-destructive"
            disabled={isPending}
          >
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <PackageDefinitionDialog
        packageDef={packageDef}
        open={openEdit}
        onOpenChange={setOpenEdit}
      />

      <DeleteConfirmDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        onConfirm={handleDelete}
        title="¿Eliminar paquete?"
        description={`Esta acción no se puede deshacer. Se eliminará permanentemente el paquete ${packageDef.name}.`}
        isPending={isPending}
      />
    </>
  );
}
