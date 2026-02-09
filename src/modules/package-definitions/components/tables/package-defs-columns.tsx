import { type ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/core/ui/badge";
import { formatCurrency } from "@/shared/utils/format";
import type { PackageDef } from "../../schemas";
import { PackageDefActions } from "./package-defs-actions";

export const columns: ColumnDef<PackageDef>[] = [
  {
    accessorKey: "id",
    header: "Código (ID)",
    cell: ({ row }) => <span className="font-mono">{row.original.id}</span>,
  },
  {
    accessorKey: "name",
    header: "Nombre",
  },
  {
    accessorKey: "sessions",
    header: "Sesiones",
  },
  {
    accessorKey: "price",
    header: "Precio",
    cell: ({ row }) => formatCurrency(row.original.price),
  },
  {
    accessorKey: "status",
    header: "Estado",
    cell: ({ row }) => {
      const status = row.original.status;
      return (
        <Badge variant={status === "Activo" ? "default" : "secondary"}>
          {status}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <PackageDefActions pkg={row.original} />,
  },
];
