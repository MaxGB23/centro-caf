"use client";

import { IconCircleCheckFilled } from "@tabler/icons-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/core/ui/badge";
import { Checkbox } from "@/core/ui/checkbox";
import { DragHandle } from "@/shared/components/data-table/components/drag-handle";
import { formatDate } from "@/shared/utils/format";
import type { UserData } from "../../schemas";
import { UserActions } from "./users-actions";
import { cn } from "@/core/utils";
import { roleNames, roleStyles, roleIcons } from "@/shared/constants/roles";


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
    header: () => <div className="pl-4">Permisos</div>,
    cell: ({ row }) => {
      const role = row.getValue("role") as keyof typeof roleNames;
      const translatedRole = roleNames[role] || role;
      const roleColor = roleStyles[role] || "text-gray-500";
      const RoleIcon = roleIcons[role] || roleIcons.Admin;

      return (
        <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
          <RoleIcon className={cn(roleColor)} />
          {translatedRole}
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
    meta: {
      className: "text-center",
    },
    cell: ({ row }) => <UserActions user={row.original} />,
  },
];
