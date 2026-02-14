"use client";

import { useTransition } from "react";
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
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/core/ui/field";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import { Button } from "@/core/ui/button";

import { createPackageDef } from "../../actions/create-package-def";
import {
  createPackageDefFormSchema,
  type CreatePackageDefFormValues
} from "../../schemas";
import { getCreatePackageDefaults } from "../../utils";

interface CreatePackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreatePackageDefDialog({
  open,
  onOpenChange,
}: CreatePackageDefDialogProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<CreatePackageDefFormValues>({
    resolver: zodResolver(createPackageDefFormSchema),
    defaultValues: getCreatePackageDefaults(),
  });

  const onSubmit = (data: CreatePackageDefFormValues) => {
    startTransition(async () => {
      const { packageDefId, name, sessions, price, description } = data;

      const result = await createPackageDef({
        packageDefId,
        name,
        sessions,
        price,
        description,
      });

      if (result.success) {
        toast.success("Tipo de paquete creado correctamente");
        onOpenChange(false);
        form.reset(getCreatePackageDefaults());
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
            <DialogTitle>Crear nuevo tipo de paquete</DialogTitle>
            <DialogDescription>
              Define un nuevo paquete base para ofrecer.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>
                <Controller
                  control={form.control}
                  name="packageDefId"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="create-id">
                        Código (ID)<span className="text-red-500">*</span>
                      </FieldLabel>
                      <Input
                        {...field}
                        id="create-id"
                        placeholder="Ej: S12"
                        value={field.value as string}
                      />
                      <p className="text-[0.8rem] text-muted-foreground">
                        Identificador único interno. Solo letras, números y guiones.
                      </p>
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  control={form.control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="create-name">
                        Nombre Visible<span className="text-red-500">*</span>
                      </FieldLabel>
                      <Input
                        {...field}
                        id="create-name"
                        placeholder="Ej: 12 Sesiones"
                        value={field.value as string}
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <Controller
                    control={form.control}
                    name="sessions"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="create-sessions">
                          Nº Sesiones<span className="text-red-500">*</span>
                        </FieldLabel>
                        <Input
                          {...field}
                          id="create-sessions"
                          type="number"
                          value={(field.value as number | string) ?? ""}
                          onChange={(e) => field.onChange(e.target.value)}
                          placeholder="Ej: 12"
                        />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />

                  <Controller
                    control={form.control}
                    name="price"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="create-price">
                          Precio Base ($)<span className="text-red-500">*</span>
                        </FieldLabel>
                        <Input
                          {...field}
                          id="create-price"
                          type="number"
                          value={field.value as number | string}
                          onChange={(e) => field.onChange(e.target.value)}
                          placeholder="$0.00"
                        />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </div>

                <Controller
                  control={form.control}
                  name="description"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="create-description">
                        Descripción (Opcional)
                      </FieldLabel>
                      <Textarea
                        {...field}
                        id="create-description"
                        rows={3}
                        placeholder="Detalles extra..."
                        value={field.value as string}
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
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
              loadingText="Creando..."
            >
              Crear Paquete
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
