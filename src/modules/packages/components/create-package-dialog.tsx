"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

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
import { packageCosts } from "@/shared/constants/packages";
import { getBrowserLocalInputValue } from "@/shared/utils/date-helpers";
import {
  type CreatePackageFormValues,
  createPackageFormSchema,
} from "../schemas";

interface CreatePackageDialogProps {
  clientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreatePackageDialog({
  clientId,
  open,
  onOpenChange,
}: CreatePackageDialogProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<CreatePackageFormValues>({
    resolver: zodResolver(createPackageFormSchema),
    defaultValues: {
      packageType: "S1",
      totalPrice: packageCosts["S1"],
      startDate: getBrowserLocalInputValue(),
    },
  });

  // Watch package type to update price
  const watchedPackageType = form.watch("packageType");
  useEffect(() => {
    if (watchedPackageType && packageCosts[watchedPackageType]) {
      form.setValue("totalPrice", packageCosts[watchedPackageType]);
    }
  }, [watchedPackageType, form]);

  function onSubmit(data: CreatePackageFormValues) {
    startTransition(async () => {
      const { packageType, totalPrice, startDate } = data;
      const formattedData = {
        clientId,
        packageType,
        totalPrice: Number(totalPrice),
        startDate, // Send as string
      };

      const result = await createPackage(formattedData);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Paquete creado correctamente");
      form.reset({
        packageType: "S1",
        totalPrice: packageCosts["S1"],
        startDate: getBrowserLocalInputValue(),
      });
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
