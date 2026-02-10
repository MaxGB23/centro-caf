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
import { deleteSession } from "@/modules/sessions/actions/delete-session";
import { LoadingButton } from "@/shared/components/ui/loading-button";

interface DeleteSessionDialogProps {
  sessionId: string | undefined;
  // clientId removido - se obtiene de DB en la action
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteSessionDialog({
  sessionId,
  open,
  onOpenChange,
}: DeleteSessionDialogProps) {
  const [isPending, startTransition] = useTransition();

  function onDelete() {
    if (!sessionId) {
      toast.error("Error interno: Sesión no encontrada. Vuelve a intentarlo");
      return;
    }

    startTransition(async () => {
      const result = await deleteSession({
        sessionId: sessionId,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Sesión eliminada correctamente");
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
          <DialogTitle>¿Eliminar sesión?</DialogTitle>
          <DialogDescription className="py-2">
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
            Eliminar sesión
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
