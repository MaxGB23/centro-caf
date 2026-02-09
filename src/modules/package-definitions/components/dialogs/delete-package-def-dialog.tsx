"use client";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import type { PackageDef } from "../../schemas";

interface DeletePackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageDef: PackageDef | null;
}

export function DeletePackageDefDialog({
  open,
  onOpenChange,
  packageDef,
}: DeletePackageDefDialogProps) {
  if (!packageDef) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>¿Estás seguro?</DialogTitle>
          <DialogDescription className="py-4">
            Estás a punto de eliminar el paquete{" "}
            <span className="font-semibold">{packageDef.name}</span> (
            {packageDef.id}). Esta acción no se puede deshacer.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={() => console.log("Delete package placeholder")}
          >
            Eliminar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
