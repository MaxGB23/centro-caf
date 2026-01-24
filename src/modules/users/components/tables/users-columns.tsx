"use client";

import { IconCircleCheckFilled } from "@tabler/icons-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/core/ui/badge";
import { Checkbox } from "@/core/ui/checkbox";
import { DragHandle } from "@/shared/components/data-table/components/drag-handle";
import { formatDate } from "@/shared/utils/format";
import type { UserData } from "../../schemas";
import { UserActions } from "./user-actions";

export const columns: ColumnDef<UserData>[] = [
  {
    id: "drag",
    header: () => null,
    cell: ({ row }) => <DragHandle id={row.original.id} />,
  },
  {
    id: "select",
    header: ({ table }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "name",
    header: "Nombre",
  },
  {
    accessorKey: "email",
    header: "Email",
  },
  {
    accessorKey: "role",
    header: "Permisos",
    cell: ({ row }) => {
      const role = row.getValue("role") as string;
      return (
        // editor text-blue-500 dark:text-cyan-400
        <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
          {role === "Admin" ? (
            <IconCircleCheckFilled className="text-green-500 dark:text-emerald-400" />
          ) : role === "Editor" ? (
            <IconCircleCheckFilled className="text-blue-500 dark:text-cyan-400" />
          ) : (
            <IconCircleCheckFilled className="text-red-500 dark:text-pink-400" />
          )}
          {role}
        </Badge>
      );
    },
  },
  {
    accessorKey: "position",
    header: "Puesto",
  },
  {
    accessorKey: "createdAt",
    header: "Registrado",
    cell: ({ row }) => {
      // Use client-side safe formatting, or keep it simple
      return (
        <span suppressHydrationWarning>
          {formatDate(row.getValue("createdAt"))}
        </span>
      );
    },
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row }) => <UserActions user={row.original} />,
  },
];
