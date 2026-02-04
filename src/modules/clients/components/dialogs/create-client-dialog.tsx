"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader, IconPlus } from "@tabler/icons-react";
import { useTransition } from "react";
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
  DialogTrigger,
} from "@/core/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/core/ui/field";
import { Input } from "@/core/ui/input";
import { Textarea } from "@/core/ui/textarea";
import { createClient } from "@/modules/clients/actions/create-client";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import {
  type CreateClientFormValues,
  createClientFormSchema,
} from "../../schemas";

interface CreateClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const initialValues: CreateClientFormValues = {
  name: "",
  age: "" as unknown as number,
  phone: "",
  email: "",
  pathology: "",
  notes: "",
};

export function CreateClientDialog({
  open,
  onOpenChange,
}: CreateClientDialogProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<CreateClientFormValues>({
    resolver: zodResolver(createClientFormSchema),
    defaultValues: initialValues,
  });

  function onSubmit(data: CreateClientFormValues) {
    startTransition(async () => {
      const { name, age, pathology, email, phone, notes } = data;

      const result = await createClient({
        name,
        age: Number(age),
        pathology,
        email,
        phone,
        notes,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Cliente creado correctamente");
      form.reset();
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
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <IconPlus />
          <span>Agregar Cliente</span>
        </Button>
      </DialogTrigger>
      <DialogContent scrollable>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col h-full overflow-hidden"
        >
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Agregar nuevo cliente</DialogTitle>
            <DialogDescription>
              Ingresa los datos del nuevo cliente para registrarlo en el
              sistema.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>
                <Controller
                  name="name"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="name">
                        Nombre completo<span className="text-destructive">*</span>
                      </FieldLabel>
                      <Input
                        {...field}
                        id="name"
                        placeholder="Nombre del cliente"
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <Controller
                    name="age"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="age">
                          Edad<span className="text-destructive">*</span>
                        </FieldLabel>
                        <Input
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={(field.value as number | string) ?? ""}
                          onChange={(e) => field.onChange(e.target.value)}
                          id="age"
                          type="number"
                          placeholder="Ej. 30"
                        />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    name="phone"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="phone">
                          Teléfono (opcional)
                        </FieldLabel>
                        <Input
                          {...field}
                          id="phone"
                          placeholder="55 1234 5678"
                        />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </div>

                <Controller
                  name="email"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="email">Email (opcional)</FieldLabel>
                      <Input
                        {...field}
                        id="email"
                        type="email"
                        placeholder="cliente@ejemplo.com"
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="pathology"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="pathology">
                        Patología<span className="text-destructive">*</span>
                      </FieldLabel>
                      <Input
                        {...field}
                        id="pathology"
                        placeholder="Ej. Dolor lumbar"
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="notes"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="notes">Notas (opcional)</FieldLabel>
                      <Textarea
                        {...field}
                        id="notes"
                        rows={3}
                        placeholder="Observaciones adicionales"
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
              loadingText="Guardando..."
            >
              Guardar cliente
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
