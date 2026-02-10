"use client";

import { AlertTriangle, Info, Package, Users } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";

interface PackageInUseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  affectedClients: number;
  packageName: string;
}

export function PackageInUseDialog({
  open,
  onOpenChange,
  affectedClients,
  packageName,
}: PackageInUseDialogProps) {

  const title = "No se puede eliminar el paquete";
  const description = "Para mantener la integridad de los datos históricos, no se pueden eliminar paquetes que tienen clientes activos o historial asociado.";
  const confirmText = 'Sugerencia: Cambia el estado a "Inactivo" para ocultarlo de nuevas asignaciones.';
  const action = "Entendido";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive dark:brightness-115 ">
            <AlertTriangle className="h-5 w-5" />
            <DialogTitle className="text-foreground">
              {title}
            </DialogTitle>
          </div>
          <DialogDescription className="text-base" asChild>
            <div className="space-y-4 py-4">
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Package className="size-5 text-primary" />
                  <span className="font-medium text-destructive dark:brightness-115">
                    {packageName}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <Users className="size-5 text-primary" />
                  <span className="font-medium text-destructive dark:brightness-115">
                    {/* if 1 "paquete" else "paquetes */}
                    Asignado a {affectedClients} paquete{affectedClients === 1 ? "" : "s"} de cliente{affectedClients === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              <div className="text-sm leading-relaxed dark:brightness-125 space-y-2">
                <p>
                  {description}
                </p>
              </div>

              <div className="text-sm text-foreground font-medium pt-2 flex gap-2 items-start">
                <Info className="h-4 w-4 mt-0.5 text-blue-500 dark:text-blue-300 shrink-0 " />
                <p>
                  {confirmText}
                </p>
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto bg-blue-500 hover:bg-blue-600 text-white border-blue-500"
          >
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
