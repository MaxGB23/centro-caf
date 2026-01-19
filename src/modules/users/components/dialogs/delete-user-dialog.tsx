"use client"

import * as React from "react"
import { IconLoader, IconTrash } from "@tabler/icons-react"
import { toast } from "sonner"
import { deleteUser } from "../../actions/delete-user"
import { getErrorMessage } from "@/core/errors/error-mapping"
import { Button } from "@/core/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog"

interface DeleteUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
}

export function DeleteUserDialog({ open, onOpenChange, userId }: DeleteUserDialogProps) {
  const [isDeleting, setIsDeleting] = React.useState(false)

  async function onDelete() {
    setIsDeleting(true)
    try {
      await deleteUser(userId)
      toast.success("Usuario eliminado correctamente")
      onOpenChange(false)
    } catch (error: any) {
      const message = getErrorMessage(error.message)
      toast.error(message)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Estás seguro?</DialogTitle>
          <DialogDescription className="py-4">
            Esta acción no se puede deshacer. Esto eliminará permanentemente al
            usuario del sistema.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={onDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <IconLoader className="mr-2 h-4 w-4 animate-spin" />
                Eliminando...
              </>
            ) : (
              "Eliminar usuario"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
