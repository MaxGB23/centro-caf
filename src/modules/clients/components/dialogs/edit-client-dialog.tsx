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
import { Textarea } from "@/core/ui/textarea";
import { updateClient } from "@/modules/clients/actions/update-client";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import {
  type PatchClientActionInput,
  type UpdateClientFormValues,
  updateClientFormSchema,
} from "../../schemas";
import type { ClientStatus } from "../details/client-detail-view";

interface EditClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: {
    id: string;
    name: string;
    age: number;
    pathology: string;
    email: string | null;
    phone: string | null;
    notes: string | null;
    status: ClientStatus;
  };
}

export function EditClientDialog({
  open,
  onOpenChange,
  client,
}: EditClientDialogProps) {
  const [isPending, startTransition] = useTransition();

  const defaultValues = getEditClientDefaults(client);

  const form = useForm<UpdateClientFormValues>({
    resolver: zodResolver(updateClientFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) {
      form.reset(getEditClientDefaults(client));
    }
  }, [open, client, form]);

  function onSubmit(data: UpdateClientFormValues) {

    const { dirtyFields } = form.formState;

    // optimization: if nothing changed, don't send request
    if (Object.keys(dirtyFields).length === 0) {
      onOpenChange(false);
      toast.success("La información ya está actualizada")
      return;
    }

    startTransition(async () => {
      const payload: PatchClientActionInput = {
        clientId: client.id,
      };

      // Only include dirty fields in the payload
      (Object.keys(dirtyFields) as Array<keyof UpdateClientFormValues>).forEach((key) => {
        if (key === "age") {
          // handle number conversion specifically if it's dirty
          payload[key] = Number(data[key]);
        } else {
          // @ts-expect-error - we know key is keyof UpdateClientFormValues and values match PatchClientActionValues partials
          payload[key] = data[key];
        }
      });

      const result = await updateClient(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Información actualizada correctamente");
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
            <DialogTitle>Editar información del cliente</DialogTitle>
            <DialogDescription>
              Actualiza los datos personales y médicos del cliente
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>
                <Controller
                  control={form.control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="edit-name">
                        Nombre completo<span className="text-red-500">*</span>
                      </FieldLabel>
                      <Input {...field} id="edit-name" />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <Controller
                    control={form.control}
                    name="age"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="edit-age">
                          Edad<span className="text-red-500">*</span>
                        </FieldLabel>
                        <Input
                          {...field}
                          id="edit-age"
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
                    name="phone"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="edit-phone">
                          Teléfono (opcional)
                        </FieldLabel>
                        <Input {...field} id="edit-phone" />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </div>

                <Controller
                  control={form.control}
                  name="email"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="edit-email">
                        Email (opcional)
                      </FieldLabel>
                      <Input {...field} id="edit-email" type="email" />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  control={form.control}
                  name="pathology"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="edit-pathology">
                        Patología<span className="text-red-500">*</span>
                      </FieldLabel>
                      <Input {...field} id="edit-pathology" />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  control={form.control}
                  name="notes"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="edit-notes">
                        Notas (opcional)
                      </FieldLabel>
                      <Textarea {...field} id="edit-notes" rows={4} />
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
                      <Label htmlFor="edit-status">Estatus</Label>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger className="w-1/2" id="edit-status">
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

function getEditClientDefaults(
  client: EditClientDialogProps["client"],
): UpdateClientFormValues {
  return {
    name: client.name,
    age: client.age,
    pathology: client.pathology,
    email: client.email ?? "",
    phone: client.phone ?? "",
    notes: client.notes ?? "",
    status: client.status,
  };
}
