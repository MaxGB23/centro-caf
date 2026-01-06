"use client"

import { useState } from "react"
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
  const [isDeletingSession, setIsDeletingSession] = useState(false)

  async function onDeleteSession() {
    if (!sessionId) return
    setIsDeletingSession(true)

    try {
      await deleteSession({ sessionId: sessionId, clientId: clientId })
      toast.success("Sesión eliminada correctamente")
      onOpenChange(false)
    } catch (error: any) {
      toast.error(error.message || "Error al eliminar la sesión")
    } finally {
      setIsDeletingSession(false)
    }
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
          <Button variant="destructive" onClick={onDeleteSession} disabled={isDeletingSession}>
            {isDeletingSession ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
