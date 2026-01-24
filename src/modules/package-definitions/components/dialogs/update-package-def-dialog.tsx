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
import { Input } from "@/core/ui/input";
import { Label } from "@/core/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select";
import type { PackageDef } from "../../schemas";

interface UpdatePackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageDef: PackageDef | null;
}

export function UpdatePackageDefDialog({
  open,
  onOpenChange,
  packageDef,
}: UpdatePackageDefDialogProps) {
  if (!packageDef) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Editar Paquete</DialogTitle>
          <DialogDescription>
            Modifica los detalles del paquete {packageDef.id}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="id-edit" className="text-right">
              Código
            </Label>
            <Input
              id="id-edit"
              defaultValue={packageDef.id}
              disabled
              className="col-span-3 bg-muted"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name-edit" className="text-right">
              Nombre
            </Label>
            <Input
              id="name-edit"
              defaultValue={packageDef.name}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="sessions-edit" className="text-right">
              Sesiones
            </Label>
            <Input
              id="sessions-edit"
              type="number"
              defaultValue={packageDef.sessions}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="price-edit" className="text-right">
              Precio
            </Label>
            <Input
              id="price-edit"
              type="number"
              defaultValue={packageDef.price}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="status-edit" className="text-right">
              Estatus
            </Label>
            <Select defaultValue={packageDef.status}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Selecciona un estatus" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Activo">Activo</SelectItem>
                <SelectItem value="Inactivo">Inactivo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => console.log("Update package placeholder")}>
            Guardar Cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
