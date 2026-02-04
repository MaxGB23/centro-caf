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
import { deleteClient } from "@/modules/clients/actions/delete-client";
import { LoadingButton } from "@/shared/components/ui/loading-button";
interface DeleteClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
}

export function DeleteClientDialog({
  open,
  onOpenChange,
  clientId,
}: DeleteClientDialogProps) {
  const [isPending, startTransition] = useTransition();

  function onDelete() {

    if (!clientId) {
      toast.error("Error interno: Cliente no encontrado. Vuelve a intentarlo");
      return;
    }

    startTransition(async () => {
      const result = await deleteClient({ clientId });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Cliente eliminado correctamente");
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
          <LoadingButton
            variant="destructive"
            onClick={onDelete}
            loading={isPending}
            loadingText="Eliminando..."
          >
            Eliminar cliente
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
