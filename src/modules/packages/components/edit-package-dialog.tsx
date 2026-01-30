"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/core/ui/field";
import { Input } from "@/core/ui/input";
import { Label } from "@/core/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select";
import { updatePackage } from "@/modules/packages/actions/update-package";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import { packageCosts } from "@/shared/constants/packages";
import {
  type PackageStatus,
  type PackageType,
  type UpdatePackageFormValues,
  updatePackageFormSchema,
} from "../schemas";

interface EditPackageDialogProps {
  package: {
    id: string;
    type: PackageType;
    cost: number;
    status: PackageStatus;
  } | null;
  clientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditPackageDialog({
  package: pkg,
  clientId,
  open,
  onOpenChange,
}: EditPackageDialogProps) {
  const [isPending, startTransition] = useTransition();

  const defaultValues = getEditPackageDefaults(pkg);

  const form = useForm<UpdatePackageFormValues>({
    resolver: zodResolver(updatePackageFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (pkg && open) {
      form.reset(getEditPackageDefaults(pkg));
    }
  }, [pkg, open, form]);

  // Watch package type to update price in edit form
  const watchedEditPackageType = form.watch("packageType");
  useEffect(() => {
    if (
      open &&
      watchedEditPackageType &&
      packageCosts[watchedEditPackageType]
    ) {
      // Only update price if it's not the initial load to preserve custom prices if any
      // For now, let's just update it to standard cost when type changes
      form.setValue("totalPrice", packageCosts[watchedEditPackageType]);
    }
  }, [watchedEditPackageType, open, form]);

  function onSubmit(data: UpdatePackageFormValues) {
    if (!pkg) {
      toast.error(
        "Error interno: Paquete no encontrado. Vuelve a intentarlo",
      );
      return;
    }

    startTransition(async () => {
      const { packageType, totalPrice, status } = data;

      const result = await updatePackage({
        packageId: pkg.id,
        clientId,
        packageType,
        totalPrice: Number(totalPrice),
        status,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Paquete actualizado correctamente");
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
      <DialogContent scrollable>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col h-full overflow-hidden"
        >
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Editar paquete</DialogTitle>
            <DialogDescription>
              Modificar los detalles del paquete
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>
                <Controller
                  control={form.control}
                  name="packageType"
                  render={({ field }) => (
                    <div className="grid gap-2">
                      <Label htmlFor="edit-package-type">Tipo de paquete</Label>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="edit-package-type">
                          <SelectValue placeholder="Selecciona el tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="S1">1 sesión</SelectItem>
                          <SelectItem value="S5">5 sesiones</SelectItem>
                          <SelectItem value="S10">10 sesiones</SelectItem>
                          <SelectItem value="S15">15 sesiones</SelectItem>
                          <SelectItem value="S20">20 sesiones</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />

                <Controller
                  control={form.control}
                  name="totalPrice"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="edit-package-price">
                        Precio total
                      </FieldLabel>
                      <Input
                        {...field}
                        id="edit-package-price"
                        type="number"
                        value={(field.value as number | string) ?? ""}
                        onChange={(e) => field.onChange(e.target.value)}
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <div className="grid gap-2">
                      <Label htmlFor="edit-package-status">Estatus</Label>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="edit-package-status">
                          <SelectValue placeholder="Selecciona el estatus" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Activo">Activo</SelectItem>
                          <SelectItem value="Terminado">Terminado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />
              </FieldGroup>
            </fieldset>
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button
              variant="outline"
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <LoadingButton
              type="submit"
              loading={isPending}
              loadingText="Guardando..."
            >
              Guardar cambios
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function getEditPackageDefaults(
  pkg: { type: PackageType; cost: number; status: PackageStatus } | null,
): UpdatePackageFormValues {
  return pkg
    ? {
      packageType: pkg.type,
      totalPrice: pkg.cost,
      status: pkg.status,
    }
    : {
      packageType: "S1",
      totalPrice: 0,
      status: "Activo",
    };
}
