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
import { deletePackage } from "@/modules/packages/actions/delete-package";
import { LoadingButton } from "@/shared/components/ui/loading-button";

interface DeletePackageDialogProps {
  packageId: string | undefined;
  clientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeletePackageDialog({
  packageId,
  clientId,
  open,
  onOpenChange,
}: DeletePackageDialogProps) {
  const [isPending, startTransition] = useTransition();

  function onDelete() {
    if (!packageId) {
      toast.error("Error interno: Paquete no encontrado. Vuelve a intentarlo");
      return;
    }

    if (!clientId) {
      toast.error("Error interno: Cliente no encontrado. Vuelve a intentarlo");
      return;
    }

    startTransition(async () => {
      const result = await deletePackage({
        packageId: packageId,
        clientId: clientId,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Paquete eliminado correctamente");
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
          <DialogTitle>¿Estás seguro?</DialogTitle>
          <DialogDescription>
            Esta acción no se puede deshacer. Se eliminará el paquete y todos
            los registros asociados.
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
            Eliminar paquete
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
