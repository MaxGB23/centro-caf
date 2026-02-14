"use client";

import { useTransition, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { Input } from "@/core/ui/input";
import { Textarea } from "@/core/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/core/ui/field";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import { Button } from "@/core/ui/button";

import { updatePackageDef } from "../../actions/update-package-def";
import {
  updatePackageDefFormSchema,
  type UpdatePackageDefFormValues,
  type UpdatePackageDefActionInput,
  type PackageDefinitionPrisma
} from "../../schemas";
import { getUpdatePackageDefDefaults } from "../../utils";

interface EditPackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pkg: PackageDefinitionPrisma;
}

export function EditPackageDefDialog({
  open,
  onOpenChange,
  pkg,
}: EditPackageDefDialogProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<UpdatePackageDefFormValues>({
    resolver: zodResolver(updatePackageDefFormSchema),
    defaultValues: getUpdatePackageDefDefaults(pkg),
  });

  // Reset form when package changes or dialog opens
  useEffect(() => {
    if (open) {
      form.reset(getUpdatePackageDefDefaults(pkg));
    }
  }, [open, pkg, form]);

  const onSubmit = (data: UpdatePackageDefFormValues) => {
    // Combinar ID (contexto) + Data del Form para crear el input del Action
    const actionInput: UpdatePackageDefActionInput = {
      packageDefId: pkg.id,
      ...data,
    };

    startTransition(async () => {
      const result = await updatePackageDef(actionInput);

      if (result.success) {
        toast.success("Paquete actualizado correctamente");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  };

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
            <DialogTitle>Editar Paquete</DialogTitle>
            <DialogDescription>
              Modifica los detalles del paquete
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>

                {/* ID (Read-only - Not part of form state) */}
                <Field>
                  <FieldLabel htmlFor="edit-id" className="gap-0.5">
                    Código (ID)
                  </FieldLabel>
                  <Input
                    id="edit-id"
                    value={pkg.id}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-[0.8rem] text-muted-foreground">
                    El identificador no se puede modificar una vez creado.
                  </p>
                </Field>

                {/* Name */}
                <Controller
                  control={form.control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="edit-name">
                        Nombre Visible<span className="text-red-500">*</span>
                      </FieldLabel>
                      <Input
                        {...field}
                        id="edit-name"
                        value={field.value as string}
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  {/* Sessions (Read-only - Not part of form state) */}
                  <Field>
                    <FieldLabel htmlFor="edit-sessions" className="gap-0.5">
                      Sesiones
                    </FieldLabel>
                    <Input
                      id="edit-sessions"
                      value={pkg.sessions}
                      disabled
                      className="bg-muted"
                    />
                  </Field>

                  {/* Price */}
                  <Controller
                    control={form.control}
                    name="price"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="edit-price">
                          Precio ($)<span className="text-red-500">*</span>
                        </FieldLabel>
                        <Input
                          {...field}
                          id="edit-price"
                          type="number"
                          value={field.value as number | string}
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </div>

                {/* Description */}
                <Controller
                  control={form.control}
                  name="description"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="edit-description">
                        Descripción (Opcional)
                      </FieldLabel>
                      <Textarea
                        {...field}
                        id="edit-description"
                        rows={3}
                        value={field.value as string}
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                {/* Status */}
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <div className="grid gap-2">
                      <FieldLabel htmlFor="edit-status">Estado</FieldLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="edit-status">
                          <SelectValue placeholder="Selecciona el estatus" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Activo">Activo</SelectItem>
                          <SelectItem value="Inactivo">Inactivo</SelectItem>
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
