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

import { deletePayment } from "@/modules/payments/actions/delete-payment"

interface DeletePaymentDialogProps {
  paymentId: string | undefined
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeletePaymentDialog({ paymentId, clientId, open, onOpenChange }: DeletePaymentDialogProps) {
  const [isDeletingPayment, setIsDeletingPayment] = useState(false)

  async function onDeletePayment() {
    if (!paymentId) return
    setIsDeletingPayment(true)

    const res = await deletePayment({ paymentId: paymentId, clientId: clientId })

    setIsDeletingPayment(false)
    if (res.error) {
      toast.error(res.error)
    } else {
      toast.success("Pago eliminado correctamente")
      onOpenChange(false)
    }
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
          <Button variant="destructive" onClick={onDeletePayment} disabled={isDeletingPayment}>
            {isDeletingPayment ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
