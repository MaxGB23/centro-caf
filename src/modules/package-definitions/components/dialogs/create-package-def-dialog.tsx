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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select";
import { LoadingButton } from "@/shared/components/ui/loading-button";

interface CreatePackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreatePackageDefDialog({
  open,
  onOpenChange,
}: CreatePackageDefDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent scrollable>
        <form className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Crear Nuevo Paquete</DialogTitle>
            <DialogDescription>
              Define un nuevo tipo de paquete para el catálogo.
            </DialogDescription>
          </DialogHeader>
          <div className="grid p-6 py-2 flex-1 overflow-y-auto">
            <fieldset>
              <FieldGroup>
                <Field>
                  <FieldLabel className="gap-0.5" htmlFor="id">
                    Código <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input id="id" placeholder="Ej: S5" />
                </Field>
                <Field>
                  <FieldLabel className="gap-0.5" htmlFor="name">
                    Nombre <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input id="name" placeholder="Ej: 5 Sesiones" />
                </Field>
                <Field>
                  <FieldLabel className="gap-0.5" htmlFor="sessions">
                    Sesiones <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input id="sessions" type="number" placeholder="5" />
                </Field>
                <Field>
                  <FieldLabel className="gap-0.5" htmlFor="price">
                    Precio <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input id="price" type="number" placeholder="$0.00" />
                </Field>
                <Field className="w-1/2">
                  <FieldLabel className="gap-0.5" htmlFor="status">
                    Estatus <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Select defaultValue="Activo">
                    <SelectTrigger id="status">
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
              onClick={() => console.log("Create package placeholder")}
            >
              Guardar paquete
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
