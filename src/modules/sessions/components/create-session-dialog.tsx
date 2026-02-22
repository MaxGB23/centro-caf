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
import { createSession } from "@/modules/sessions/actions/create-session";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import { getCreateSessionDefaults } from "../utils";
import { ConfirmPendingSessionDialog } from "./confirm-pending-session-dialog";
import { ConfirmScheduleConflictDialog } from "./confirm-schedule-conflict-dialog";
import {
  type CreateSessionFormValues,
  createSessionFormSchema,
} from "../schemas";
import { useSessionWarnings } from "../hooks/use-session-warnings";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

interface CreateSessionDialogProps {
  packageId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialDate?: string | null;
  initialTime?: string | null;
}

export function CreateSessionDialog({
  packageId,
  open,
  onOpenChange,
  initialDate,
  initialTime,
}: CreateSessionDialogProps) {
  const [isPending, startTransition] = useTransition();
  const { warnings, bypassedCodes, handleWarning, bypassWarning, closeWarning, clearWarnings } = useSessionWarnings();

  const defaultValues = getCreateSessionDefaults(packageId);
  if (initialDate) defaultValues.sessionDate = initialDate;
  if (initialTime) defaultValues.sessionTime = initialTime;

  const form = useForm<CreateSessionFormValues>({
    resolver: zodResolver(createSessionFormSchema),
    defaultValues,
  });

  // Reset form + warnings when opening or changing package
  useEffect(() => {
    if (open) {
      const newDefaults = getCreateSessionDefaults(packageId);
      if (initialDate) newDefaults.sessionDate = initialDate;
      if (initialTime) newDefaults.sessionTime = initialTime;
      form.reset(newDefaults);
      clearWarnings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packageId, open, initialDate, initialTime]);

  function onSubmit(data: CreateSessionFormValues) {
    startTransition(async () => {
      const { sessionDate, sessionTime, status } = data;

      const result = await createSession({
        packageId,
        sessionDate,
        sessionTime,
        status,
        skipWarningCodes: bypassedCodes.length > 0 ? bypassedCodes : undefined,
      });

      if (!result.success && result.warning) {
        handleWarning(result.warning);
        return;
      }

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Sesión registrada correctamente");
      form.reset(getCreateSessionDefaults(packageId));
      clearWarnings();
      onOpenChange(false);
    });
  }

  /** Re-submit the form after a warning was bypassed */
  function submitWithBypass(code: string) {
    bypassWarning(code);
    // bypassWarning updates state async, so we pass the new list directly
    const newBypassed = [...bypassedCodes, code];
    const data = form.getValues();

    startTransition(async () => {
      const result = await createSession({
        packageId,
        sessionDate: data.sessionDate,
        sessionTime: data.sessionTime,
        status: data.status,
        skipWarningCodes: newBypassed,
      });

      if (!result.success && result.warning) {
        handleWarning(result.warning);
        return;
      }

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Sesión registrada correctamente");
      form.reset(getCreateSessionDefaults(packageId));
      clearWarnings();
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
            <DialogTitle>Agregar sesión</DialogTitle>
            <DialogDescription>
              Registrar asistencia a una sesión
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
                        <FieldLabel htmlFor="session-date">Fecha</FieldLabel>
                        <Input {...field} id="session-date" type="date" />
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
                        <FieldLabel htmlFor="session-time">Hora</FieldLabel>
                        <Input {...field} id="session-time" type="time" />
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
                      <Label htmlFor="session-status">Estatus</Label>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="session-status">
                          <SelectValue placeholder="Selecciona el estatus" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pendiente">Pendiente</SelectItem>
                          <SelectItem value="Asistida">Asistida</SelectItem>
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
              Guardar sesión
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>

      {warnings.pending && (
        <ConfirmPendingSessionDialog
          open={!!warnings.pending}
          onOpenChange={(isOpen) => { if (!isOpen) closeWarning("pending"); }}
          onConfirm={() => submitWithBypass(APP_ERROR_CODES.PENDING_SESSION_EXISTS)}
          existingSession={{ date: warnings.pending.date }}
        />
      )}

      {warnings.conflict && (
        <ConfirmScheduleConflictDialog
          open={!!warnings.conflict}
          onOpenChange={(isOpen) => { if (!isOpen) closeWarning("conflict"); }}
          onConfirm={() => submitWithBypass(APP_ERROR_CODES.SCHEDULE_CONFLICT)}
          conflictingSession={warnings.conflict}
        />
      )}
    </Dialog>
  );
}
