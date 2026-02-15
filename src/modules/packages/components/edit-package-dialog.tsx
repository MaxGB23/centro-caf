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

import type { PackageDefinitionPrisma } from "@/modules/package-definitions/schemas";
import {
  type PackageStatus,
  type PackageType,
  type UpdatePackageFormValues,
  updatePackageFormSchema,
} from "../schemas";
import { getUpdatePackageDefaults } from "../utils";

interface EditPackageDialogProps {
  package: {
    id: string;
    type: PackageType;
    cost: number;
    status: PackageStatus;
    startDate: Date;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availablePackages?: PackageDefinitionPrisma[];
}

export function EditPackageDialog({
  package: pkg,
  open,
  onOpenChange,
  availablePackages,
}: EditPackageDialogProps) {
  const [isPending, startTransition] = useTransition();

  const defaultValues = getUpdatePackageDefaults(pkg);

  const form = useForm<UpdatePackageFormValues>({
    resolver: zodResolver(updatePackageFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) {
      form.reset(getUpdatePackageDefaults(pkg));
    }
  }, [pkg, open, form]);

  function onSubmit(data: UpdatePackageFormValues) {
    startTransition(async () => {
      const { packageType, totalPrice, status, startDate } = data;

      const result = await updatePackage({
        packageId: pkg.id,
        packageType,
        totalPrice,
        status,
        startDate,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Paquete actualizado correctamente");
      onOpenChange(false);
    });
  }

  // Filter packages: Active ones OR the current one (even if inactive)
  const displayedPackages = availablePackages
    ? availablePackages.filter(
      (p) => p.status === "Activo" || p.id === pkg.type
    )
    : null;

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
          noValidate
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
                        onValueChange={(value) => {
                          field.onChange(value);
                          // Only update price when user manually changes the type
                          if (availablePackages) {
                            const p = availablePackages.find(
                              (def) => def.id === value
                            );
                            if (p) form.setValue("totalPrice", p.price);
                          } else {
                            // Fallback removed
                          }
                        }}
                        value={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="edit-package-type">
                          <SelectValue placeholder="Selecciona el tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          {displayedPackages ? (
                            displayedPackages.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.name} - ${p.price}
                              </SelectItem>
                            ))
                          ) : (
                            // Legacy Fallback
                            <>
                              <SelectItem value="S1">1 sesión</SelectItem>
                              <SelectItem value="S5">5 sesiones</SelectItem>
                              <SelectItem value="S10">10 sesiones</SelectItem>
                              <SelectItem value="S15">15 sesiones</SelectItem>
                              <SelectItem value="S20">20 sesiones</SelectItem>
                            </>
                          )}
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
                        Costo total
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
                  name="startDate"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="edit-package-date">
                        Fecha de inicio
                      </FieldLabel>
                      <Input
                        {...field}
                        id="edit-package-date"
                        type="date"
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
    </Dialog >
  );
}
