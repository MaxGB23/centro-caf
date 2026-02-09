"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { Button } from "@/core/ui/button";
import { LoadingButton } from "@/shared/components/ui/loading-button";

import { togglePackageStatus } from "../../actions/toggle-package-status";
import type { PackageDef } from "../../schemas";

interface ArchiveConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pkg: PackageDef;
}

export function ArchiveConfirmDialog({
  open,
  onOpenChange,
  pkg,
}: ArchiveConfirmDialogProps) {
  const [isPending, startTransition] = useTransition();

  const isActive = pkg.status === "Activo";
  const action = isActive ? "Desactivar" : "Activar";
  const title = `¿Estás seguro de ${action.toLowerCase()} este paquete?`;
  const description = isActive
    ? `El paquete "${pkg.name}" dejará de estar disponible para nuevos clientes. Los clientes que ya lo tengan asignado podrán seguir usándolo hasta terminar sus sesiones. El historial no se borrará.`
    : `El paquete "${pkg.name}" volverá a estar disponible para ser asignado a nuevos clientes.`;

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await togglePackageStatus({ id: pkg.id });

      if (result.success) {
        toast.success(`Paquete ${isActive ? "desactivado" : "activado"} correctamente`);
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100">
              <AlertTriangle className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="flex-1">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription className="mt-2">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <LoadingButton
            variant={isActive ? "destructive" : "default"}
            loading={isPending}
            onClick={handleConfirm}
          >
            {action}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
