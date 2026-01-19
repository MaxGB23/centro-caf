"use client"

import { useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/core/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog"

import { deleteSession } from "@/modules/sessions/actions/delete-session"

interface DeleteSessionDialogProps {
  sessionId: string | undefined
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeleteSessionDialog({ sessionId, clientId, open, onOpenChange }: DeleteSessionDialogProps) {
  const [isPending, startTransition] = useTransition()

  function onDeleteSession() {
    if (!sessionId) {
      toast.error("Error interno: Sesión no encontrada. Vuelve a intentarlo")
      return
    }

    startTransition(async () => {
      const result = await deleteSession({ sessionId: sessionId, clientId: clientId })

      if (!result.success) {
        toast.error(result.error)
        return
      }

      toast.success("Sesión eliminada correctamente")
      onOpenChange(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Eliminar sesión?</DialogTitle>
          <DialogDescription>
            Esta acción no se puede deshacer.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant="destructive" onClick={onDeleteSession} disabled={isPending}>
            {isPending ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
