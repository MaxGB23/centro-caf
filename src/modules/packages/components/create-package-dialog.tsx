"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useTransition } from "react";
import { useForm, Controller } from "react-hook-form";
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
import { createPackage } from "@/modules/packages/actions/create-package";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import type { PackageDefinition } from "@/core/db/generated/prisma/client";
import {
  type CreatePackageFormValues,
  createPackageFormSchema,
} from "../schemas";
import { getCreatePackageDefaults } from "../utils";

interface CreatePackageDialogProps {
  clientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availablePackages: PackageDefinition[];
}

export function CreatePackageDialog({
  clientId,
  open,
  onOpenChange,
  availablePackages,
}: CreatePackageDialogProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<CreatePackageFormValues>({
    resolver: zodResolver(createPackageFormSchema),
    defaultValues: getCreatePackageDefaults(availablePackages),
  });

  const watchedPackageType = form.watch("packageType");

  // Update price when package type changes
  useEffect(() => {
    if (watchedPackageType) {
      const selectedPkg = availablePackages.find(p => p.id === watchedPackageType);
      if (selectedPkg) {
        form.setValue("totalPrice", selectedPkg.price);
      }
    }
  }, [watchedPackageType, form, availablePackages]);

  function onSubmit(data: CreatePackageFormValues) {
    startTransition(async () => {
      const { packageType, totalPrice, startDate } = data;

      const result = await createPackage({
        clientId,
        packageType,
        totalPrice,
        startDate,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Paquete creado correctamente");
      form.reset(getCreatePackageDefaults(availablePackages));
      onOpenChange(false);
    });
  }

  // Filter only active packages for new assignments
  const activePackages = availablePackages.filter(p => p.status === "Activo");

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
            <DialogTitle>Agregar nuevo paquete</DialogTitle>
            <DialogDescription>
              Crea un nuevo paquete de sesiones para el cliente
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>
                <Controller
                  control={form.control}
                  name="packageType"
                  render={({ field }) => (
                    <div className="grid gap-4">
                      <Label htmlFor="package-type">Tipo de paquete</Label>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="package-type">
                          <SelectValue placeholder="Selecciona un paquete" />
                        </SelectTrigger>
                        <SelectContent>
                          {activePackages.map((pkg) => (
                            <SelectItem key={pkg.id} value={pkg.id}>
                              {pkg.name} - ${pkg.price} ({pkg.sessions} sesiones)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />

                <div className="grid gap-6">
                  <Controller
                    control={form.control}
                    name="totalPrice"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="package-price">
                          Costo total
                        </FieldLabel>
                        <Input
                          {...field}
                          id="package-price"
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
                        <FieldLabel htmlFor="package-date">
                          Fecha de inicio
                        </FieldLabel>
                        <Input {...field} id="package-date" type="date" />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </div>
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
              Guardar paquete
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
