"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, useTransition } from "react";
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
  const [pendingWarning, setPendingWarning] = useState<{ date: string } | null>(
    null,
  );
  const [conflictWarning, setConflictWarning] = useState<{ date: string, clientName: string } | null>(
    null,
  );
  const [bypassedWarnings, setBypassedWarnings] = useState<string[]>([]);

  const defaultValues = getCreateSessionDefaults(packageId);
  if (initialDate) defaultValues.sessionDate = initialDate;
  if (initialTime) defaultValues.sessionTime = initialTime;

  const form = useForm<CreateSessionFormValues>({
    resolver: zodResolver(createSessionFormSchema),
    defaultValues,
  });

  // Reset form when opening or changing package
  useEffect(() => {
    if (open) {
      const newDefaults = getCreateSessionDefaults(packageId);
      if (initialDate) newDefaults.sessionDate = initialDate;
      if (initialTime) newDefaults.sessionTime = initialTime;
      form.reset(newDefaults);
      setPendingWarning(null);
      setConflictWarning(null);
      setBypassedWarnings([]);
    }
  }, [packageId, open, form, initialDate, initialTime]);

  function onSubmit(data: CreateSessionFormValues) {
    startTransition(async () => {
      const { sessionDate, sessionTime, status } = data;

      const result = await createSession({
        packageId,
        sessionDate,
        sessionTime,
        status,
        skipWarningCodes: bypassedWarnings.length > 0 ? bypassedWarnings : undefined,
      });

      if (!result.success && result.warning) {
        if (result.warning.code === "PENDING_SESSION_EXISTS") {
          setPendingWarning({
            date: result.warning.data.existingSessionDate,
          });
          return;
        }

        if (result.warning.code === "SCHEDULE_CONFLICT") {
          setConflictWarning({
            date: result.warning.data.existingSessionDate,
            clientName: result.warning.data.clientName,
          });
          return;
        }
      }

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Sesión registrada correctamente");
      form.reset(getCreateSessionDefaults(packageId));
      onOpenChange(false);
    });
  }

  function handleForceCreatePending() {
    const data = form.getValues();
    startTransition(async () => {
      const { sessionDate, sessionTime, status } = data;

      const newBypassed = [...bypassedWarnings, "PENDING_SESSION_EXISTS"];
      setBypassedWarnings(newBypassed);

      const result = await createSession({
        packageId,
        sessionDate,
        sessionTime,
        status,
        skipWarningCodes: newBypassed,
      });

      // It might STILL fail if there's a schedule conflict after bypassing pending session
      if (!result.success && result.warning) {
        if (result.warning.code === "SCHEDULE_CONFLICT") {
          setPendingWarning(null); // Close this one
          setConflictWarning({
            date: result.warning.data.existingSessionDate,
            clientName: result.warning.data.clientName,
          });
          return;
        }
      }

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Sesión registrada correctamente");
      form.reset(getCreateSessionDefaults(packageId));
      setPendingWarning(null);
      setBypassedWarnings([]);
      onOpenChange(false);
    });
  }

  function handleForceCreateConflict() {
    const data = form.getValues();
    startTransition(async () => {
      const { sessionDate, sessionTime, status } = data;

      const newBypassed = [...bypassedWarnings, "SCHEDULE_CONFLICT"];
      setBypassedWarnings(newBypassed);

      const result = await createSession({
        packageId,
        sessionDate,
        sessionTime,
        status,
        skipWarningCodes: newBypassed,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Sesión registrada correctamente");
      form.reset(getCreateSessionDefaults(packageId));
      setConflictWarning(null);
      setBypassedWarnings([]);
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

      {pendingWarning && (
        <ConfirmPendingSessionDialog
          open={!!pendingWarning}
          onOpenChange={(isOpen) => !isOpen && setPendingWarning(null)}
          onConfirm={handleForceCreatePending}
          existingSession={{ date: pendingWarning.date }}
        />
      )}

      {conflictWarning && (
        <ConfirmScheduleConflictDialog
          open={!!conflictWarning}
          onOpenChange={(isOpen) => !isOpen && setConflictWarning(null)}
          onConfirm={handleForceCreateConflict}
          conflictingSession={conflictWarning}
        />
      )}
    </Dialog>
  );
}


