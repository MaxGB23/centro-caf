"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { AlertCircle, AlertTriangle, MessageCircleQuestionMark } from "lucide-react";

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

  const title = "Terminar paquete";
  const description = "¿Estás seguro de que deseas marcar este paquete como terminado?";
  const confirmText = "El paquete dejará de estar activo y no se podrán agregar más sesiones, aunque tenga sesiones disponibles.";
  const action = "Confirmar terminación";

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen && isPending) return;
        onOpenChange(newOpen);
      }}
    >
      <DialogContent>
        <DialogHeader className="mb-4 gap-4">
          <div className="flex items-center gap-2 text-blue-500 dark:text-blue-300 mb-2">
            <MessageCircleQuestionMark className="h-6 w-6" />
            <DialogTitle className="text-foreground">{title}</DialogTitle>
          </div>
          <DialogDescription className="leading-relaxed text-left" asChild>
            <div className="flex flex-col">
              <span>{description}</span>
              <span>{confirmText}</span>
            </div>
          </DialogDescription>
          <p className="text-sm text-foreground font-medium pt-2 text-left">Puedes volver a activarlo cuando quieras.</p>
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
            className="bg-blue-500 hover:bg-blue-600 text-white"
          >
            {action}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
