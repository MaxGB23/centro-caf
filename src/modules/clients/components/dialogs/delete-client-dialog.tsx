"use client"

import { useTransition } from "react"
import { IconLoader } from "@tabler/icons-react"
import { toast } from "sonner"
import { deleteClient } from "@/modules/clients/actions/delete-client"
import { Button } from "@/core/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/dialog"

interface DeleteClientDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  clientId: string
}

export function DeleteClientDialog({ open, onOpenChange, clientId }: DeleteClientDialogProps) {
  const [isPending, startTransition] = useTransition()

  function onDelete() {
    startTransition(async () => {
      const result = await deleteClient(clientId)

      if (!result.success) {
        toast.error(result.error)
        return
      }

      toast.success("Cliente eliminado correctamente")
      onOpenChange(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Estás completamente seguro?</DialogTitle>
          <DialogDescription className="py-4">
            Esta acción no se puede deshacer. Esto eliminará permanentemente al
            cliente y todos sus datos asociados (paquetes, sesiones y pagos).
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={onDelete}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <IconLoader className="mr-2 h-4 w-4 animate-spin" />
                Eliminando...
              </>
            ) : (
              "Eliminar cliente"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
