"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { LoadingButton } from "@/shared/components/ui/loading-button";

import { terminatePackage } from "@/modules/packages/actions/terminate-package";

interface TerminatePackageDialogProps {
  packageId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TerminatePackageDialog({
  packageId,
  open,
  onOpenChange,
}: TerminatePackageDialogProps) {
  const [isPending, startTransition] = useTransition();

  function onConfirm() {
    startTransition(async () => {
      const result = await terminatePackage({ packageId });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Paquete terminado correctamente");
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
          <div className="flex items-center gap-2 text-amber-500 mb-2">
            <AlertCircle className="h-6 w-6" />
            <DialogTitle className="text-foreground">Terminar paquete</DialogTitle>
          </div>
          <DialogDescription>
            ¿Estás seguro de que deseas marcar este paquete como terminado?
            <br />
            El paquete dejará de estar activo y no se podrán agregar más sesiones, aunque tenga sesiones disponibles.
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
            variant="default" // No destructive, just action
            onClick={onConfirm}
            loading={isPending}
            loadingText="Terminando..."
          >
            Confirmar terminación
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
