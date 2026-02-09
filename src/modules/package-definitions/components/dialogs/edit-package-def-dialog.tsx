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
import { Field, FieldGroup, FieldLabel } from "@/core/ui/field";
import { Input } from "@/core/ui/input";
import { LoadingButton } from "@/shared/components/ui/loading-button";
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
      <DialogContent scrollable>
        <form className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Editar Paquete</DialogTitle>
            <DialogDescription>
              Modifica los detalles del paquete {packageDef.id}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid p-6 py-2 flex-1 overflow-y-auto">
            <fieldset>
              <FieldGroup>
                <Field>
                  <FieldLabel className="gap-0.5" htmlFor="id-edit">
                    Código <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="id-edit"
                    defaultValue={packageDef.id}
                    disabled
                    className="bg-muted"
                  />
                </Field>
                <Field>
                  <FieldLabel className="gap-0.5" htmlFor="name-edit">
                    Nombre <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="name-edit"
                    defaultValue={packageDef.name}
                    placeholder="Ej: 5 Sesiones"
                  />
                </Field>
                <Field>
                  <FieldLabel className="gap-0.5" htmlFor="sessions-edit">
                    Sesiones <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="sessions-edit"
                    type="number"
                    defaultValue={packageDef.sessions}
                  />
                </Field>
                <Field>
                  <FieldLabel className="gap-0.5" htmlFor="price-edit">
                    Precio <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="price-edit"
                    type="number"
                    defaultValue={packageDef.price}
                  />
                </Field>
                <Field className="w-1/2">
                  <FieldLabel className="gap-0.5" htmlFor="status-edit">
                    Estatus <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Select defaultValue={packageDef.status}>
                    <SelectTrigger id="status-edit">
                      <SelectValue placeholder="Selecciona un estatus" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Activo">Activo</SelectItem>
                      <SelectItem value="Inactivo">Inactivo</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </FieldGroup>
            </fieldset>
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <LoadingButton
              loading={false}
              onClick={() => console.log("Update package placeholder")}
            >
              Guardar Cambios
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
