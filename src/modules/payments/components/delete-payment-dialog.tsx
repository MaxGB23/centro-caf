"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { deletePayment } from "@/modules/payments/actions/delete-payment";
import { LoadingButton } from "@/shared/components/ui/loading-button";

interface DeletePaymentDialogProps {
  paymentId: string | undefined;
  clientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeletePaymentDialog({
  paymentId,
  clientId,
  open,
  onOpenChange,
}: DeletePaymentDialogProps) {
  const [isPending, startTransition] = useTransition();

  function onDelete() {
    if (!paymentId) return;

    startTransition(async () => {
      const result = await deletePayment({
        paymentId: paymentId,
        clientId: clientId,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Pago eliminado correctamente");
      onOpenChange(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen && isPending) return;
        onOpenChange(newOpen);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Eliminar pago?</DialogTitle>
          <DialogDescription>
            Esta acción no se puede deshacer.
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
          <LoadingButton
            variant="destructive"
            onClick={onDelete}
            loading={isPending}
            loadingText="Eliminando..."
          >
            Eliminar pago
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
