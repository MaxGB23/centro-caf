"use client"

import { useState } from "react"
import { IconDotsVertical, IconTrash, IconPencil } from "@tabler/icons-react"
import { Button } from "@/core/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu"
import { UpdateUserDialog } from "./dialogs/update-user-dialog"
import { DeleteUserDialog } from "./dialogs/delete-user-dialog"
import { UserData } from "../schemas"

export function UserActions({ user }: { user: UserData }) {
  const [showUpdateDialog, setShowUpdateDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <IconDotsVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setShowUpdateDialog(true)}>
            <IconPencil className="mr-0.5 h-4 w-4 text-blue-500 dark:text-blue-400" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setShowDeleteDialog(true)} className="">
            <IconTrash className="mr-0.5 h-4 w-4 text-destructive" />
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UpdateUserDialog user={user} open={showUpdateDialog} onOpenChange={setShowUpdateDialog} />
      <DeleteUserDialog userId={user.id} open={showDeleteDialog} onOpenChange={setShowDeleteDialog} />
    </>
  )
}
