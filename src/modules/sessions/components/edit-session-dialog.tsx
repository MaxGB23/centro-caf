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
import { updateSession } from "@/modules/sessions/actions/update-session";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import {
  formatToLocalInputDate,
  formatToLocalInputTime,
  getBrowserLocalInputValue,
} from "@/shared/utils/date-helpers";
import {
  type UpdateSessionFormValues,
  updateSessionFormSchema,
} from "../schemas";

interface EditSessionDialogProps {
  session: {
    id: string;
    date: Date | null;
    status: string;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditSessionDialog({
  session,
  open,
  onOpenChange,
}: EditSessionDialogProps) {
  const [isPending, startTransition] = useTransition();

  const defaultValues = getEditSessionDefaults(session);

  const form = useForm<UpdateSessionFormValues>({
    resolver: zodResolver(updateSessionFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) {
      form.reset(getEditSessionDefaults(session));
    }
  }, [session, open, form]);

  function onSubmit(data: UpdateSessionFormValues) {
    startTransition(async () => {
      const { sessionDate, sessionTime, status } = data;

      const result = await updateSession({
        sessionId: session.id,
        sessionDate,
        sessionTime,
        status,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Sesión actualizada correctamente");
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
            <DialogTitle>Editar sesión</DialogTitle>
            <DialogDescription>
              Modificar los detalles de la sesión
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <Controller
                    control={form.control}
                    name="sessionDate"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="edit-session-date">
                          Fecha
                        </FieldLabel>
                        <Input {...field} id="edit-session-date" type="date" />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name="sessionTime"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="edit-session-time">
                          Hora
                        </FieldLabel>
                        <Input {...field} id="edit-session-time" type="time" />
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </div>

                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <div className="grid gap-2">
                      <Label htmlFor="edit-session-status">Estatus</Label>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="edit-session-status">
                          <SelectValue placeholder="Selecciona el estatus" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Asistida">Asistida</SelectItem>
                          <SelectItem value="Pendiente">Pendiente</SelectItem>
                          <SelectItem value="Cancelada">Cancelada</SelectItem>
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

function getEditSessionDefaults(
  session: EditSessionDialogProps["session"],
): UpdateSessionFormValues {
  const dateObj = new Date(session.date || new Date());
  return {
    sessionDate: formatToLocalInputDate(dateObj),
    sessionTime: formatToLocalInputTime(dateObj),
    status: session.status as "Pendiente" | "Asistida" | "Cancelada",
  };
}
