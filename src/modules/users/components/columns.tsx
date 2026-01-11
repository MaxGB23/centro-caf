
"use client"

import { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal } from "lucide-react"

import { Button } from "@/core/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu"
import { UserDialog } from "./user-dialog"
import { useState } from "react"
import { deleteUser } from "../actions"
import { toast } from "sonner"
import { useTransition } from "react"

import { DeleteConfirmDialog } from "@/shared/components/delete-confirm-dialog"

// Define shape of User data used in table
export type UserData = {
  id: string
  name: string
  email: string
  role: string
  position: string
  createdAt: Date
  // ...
}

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
    header: "Rol",
    cell: ({ row }) => {
      const role = row.getValue("role") as string;
      // Simple badge or text
      return <span className="font-medium">{role}</span>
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
      return new Date(row.getValue("createdAt")).toLocaleDateString();
    }
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row }) => {
      const user = row.original;

      // We need state for the Dialog if we trigger it from here
      // But we can't easily put state inside the column definition hook?
      // Actually we can, because this `cell` function returns a React Node.
      // So we can create a small component here.

      return <ActionCell user={user} />
    },
  },
]

function ActionCell({ user }: { user: UserData }) {
  const [openEdit, setOpenEdit] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      await deleteUser(user.id);
      toast.success("Usuario eliminado");
      setOpenDelete(false);
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0 ml-4">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setOpenEdit(true)}>
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenDelete(true)} className="text-destructive focus:text-destructive">
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UserDialog user={user} open={openEdit} onOpenChange={setOpenEdit} />

      <DeleteConfirmDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        onConfirm={handleDelete}
        title="¿Eliminar usuario?"
        description={`Esta acción no se puede deshacer. Se eliminará permanentemente al usuario ${user.name}.`}
        isPending={isPending}
      />
    </>
  )
}
