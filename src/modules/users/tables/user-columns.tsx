"use client"

import { ColumnDef } from "@tanstack/react-table"
import { UserData } from "../schemas"
import { UserActions } from "../components/user-actions"
import { Badge } from "@/core/ui/badge"
import { IconCircleCheckFilled } from "@tabler/icons-react"

export const columns: ColumnDef<UserData>[] = [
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
          {role === "Admin" ? <IconCircleCheckFilled className="text-green-500 dark:text-emerald-400" /> : role === "Editor" ? <IconCircleCheckFilled className="text-blue-500 dark:text-cyan-400" /> : <IconCircleCheckFilled className="text-red-500 dark:text-pink-400" />}
          {role}
        </Badge>
      )
    }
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
      return new Date(row.getValue("createdAt")).toLocaleDateString();
    }
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row }) => <UserActions user={row.original} />,
  },
]
