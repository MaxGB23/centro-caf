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

import { updatePackageDefStatus } from "../../actions/update-package-def-status";
import type { PackageDefinitionPrisma } from "../../schemas";

interface ArchiveConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pkg: PackageDefinitionPrisma;
}

export function ArchiveConfirmDialog({
  open,
  onOpenChange,
  pkg,
}: ArchiveConfirmDialogProps) {
  const [isPending, startTransition] = useTransition();

  const isActive = pkg.status === "Activo";
  const action = isActive ? "Desactivar" : "Activar";
  const loadingText = isActive ? "Desactivando" : "Activando";
  const title = `¿Estás seguro de ${action.toLowerCase()} este paquete?`;
  const description = isActive
    ? `El paquete "${pkg.name}" dejará de estar disponible para nuevos clientes. Los clientes que ya lo tengan asignado podrán seguir usándolo hasta terminar sus sesiones. El historial no se borrará.`
    : `El paquete "${pkg.name}" volverá a estar disponible para ser asignado a nuevos clientes.`;

  const confirmText = isActive
    ? "Puedes volver a activarlo cuando quieras."
    : "¿Estás seguro de que deseas proceder con la activación?";

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await updatePackageDefStatus({ packageDefId: pkg.id });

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
            <div className="flex-1">
              <DialogTitle className="text-left leading-relaxed">{title}</DialogTitle>
              <DialogDescription className="text-left py-4" asChild>
                <div className="flex flex-col gap-2">
                  <span>{description}</span>
                  <span className="font-medium text-foreground">{confirmText}</span>
                </div>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="gap-2">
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
            loadingText={loadingText}
            onClick={handleConfirm}
            className={isActive ? "" : "bg-blue-500 hover:bg-blue-600"}
          >
            {action}
            texto de ejemplo para probar el comportamiento del botón cuando el texto es muy largo
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
