"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { deletePackageDefinition } from "../../actions/delete-package-def";
import type { PackageDefinitionPrisma } from "../../schemas";
import { PackageInUseDialog } from "./package-in-use-dialog";

interface DeletePackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageDef: PackageDefinitionPrisma | null;
  onSuccess?: () => void;
}

export function DeletePackageDefDialog({
  open,
  onOpenChange,
  packageDef,
  onSuccess,
}: DeletePackageDefDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [blockDialog, setBlockDialog] = useState<{
    open: boolean;
    data: { affectedClients: number; packageName: string } | null;
  }>({ open: false, data: null });

  if (!packageDef) return null;

  const handleDelete = () => {
    startTransition(async () => {
      try {
        const result = await deletePackageDefinition({
          packageDefId: packageDef.id,
        });

        if (result.success) {
          toast.success("Paquete eliminado correctamente");
          onOpenChange(false);
          onSuccess?.();
        } else if (result.warning) {
          // Si hay warning (bloqueo por uso), cerramos este dialog y mostramos el de bloqueo
          onOpenChange(false);
          setBlockDialog({
            open: true,
            data: {
              affectedClients: result.warning.data.affectedClients,
              packageName: packageDef.name,
            },
          });
        } else {
          // Error genérico
          toast.error(result.error || "Error al eliminar el paquete");
        }
      } catch (error) {
        toast.error("Ocurrió un error inesperado");
      }
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader className="flex flex-row items-center gap-4">
            <div className="text-left">
              <DialogTitle>¿Eliminar paquete permanentemente?</DialogTitle>
              <DialogDescription className="py-4">
                Estás a punto de eliminar el paquete{" "}
                <span className="font-semibold text-foreground">
                  {packageDef.name}
                </span>{" "}
                ({packageDef.id}). Esta acción no se puede deshacer.
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogFooter className="sm:justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending ? "Eliminando..." : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {blockDialog.data && (
        <PackageInUseDialog
          open={blockDialog.open}
          onOpenChange={(isOpen) =>
            setBlockDialog((prev) => ({ ...prev, open: isOpen }))
          }
          affectedClients={blockDialog.data.affectedClients}
          packageName={blockDialog.data.packageName}
        />
      )}
    </>
  );
}
