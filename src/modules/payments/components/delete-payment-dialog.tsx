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

import { deletePayment } from "@/modules/payments/actions/delete-payment"

interface DeletePaymentDialogProps {
  paymentId: string | undefined
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeletePaymentDialog({ paymentId, clientId, open, onOpenChange }: DeletePaymentDialogProps) {
  const [isPending, startTransition] = useTransition()

  function onDeletePayment() {
    if (!paymentId) return

    startTransition(async () => {
      const result = await deletePayment({ paymentId: paymentId, clientId: clientId })

      if (!result.success) {
        toast.error(result.error)
        return
      }

      toast.success("Pago eliminado correctamente")
      onOpenChange(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Eliminar pago?</DialogTitle>
          <DialogDescription>
            Esta acción no se puede deshacer.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant="destructive" onClick={onDeletePayment} disabled={isPending}>
            {isPending ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
