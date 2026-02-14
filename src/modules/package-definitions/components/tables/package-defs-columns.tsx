import { type ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import { formatCurrency } from "@/shared/utils/format";
import type { PackageDefinitionPrisma } from "../../schemas";
import { PackageDefActions } from "./package-defs-actions";
import { IconCircleCheckFilled, IconXboxXFilled } from "@tabler/icons-react";
import { ArrowUpDown } from "lucide-react";

export const columns: ColumnDef<PackageDefinitionPrisma>[] = [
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
        <ArrowUpDown className="size-4 ml-1" />
      </Button>
    ),
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("price"));
      return <div className="font-medium">{formatCurrency(amount)}</div>;
    },
  },
  {
    accessorKey: "status",
    header: () => <div className="pl-4">Estatus</div>,
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      return (
        <div className="">
          {status === "Activo" && (
            <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
              <IconCircleCheckFilled className="text-green-500 dark:text-emerald-400 size-4" />
              Activo
            </Badge>
          )}
          {status === "Inactivo" && (
            <Badge
              variant="outline"
              className="gap-1.5 p-4 py-2 text-sm text-foreground bg-neutral-50/50 dark:bg-neutral-900/50 dark:text-white"
            >
              <IconXboxXFilled className="text-destructive dark:text-pink-400 size-4" />
              Inactivo
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "description",
    header: "Descripción",
    cell: ({ row }) => (
      // muted if no description
      row.getValue("description") ? (
        <div className=" text-foreground">{row.getValue("description")}</div>
      ) : (
        <div className=" text-muted-foreground">Sin descripción</div>
      )
    ),
  },
  {
    id: "actions",
    header: () => <div className="text-center">Acciones</div>,
    cell: ({ row }) => <PackageDefActions pkg={row.original} />,
  },
];
