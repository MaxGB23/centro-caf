"use client";

import { useState, useTransition, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/core/ui/button";
import { Input } from "@/core/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { createSession } from "@/modules/sessions/actions/create-session";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import { useSessionWarnings } from "@/modules/sessions/hooks/use-session-warnings";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { ConfirmPendingSessionDialog } from "@/modules/sessions/components/confirm-pending-session-dialog";
import { ConfirmScheduleConflictDialog } from "@/modules/sessions/components/confirm-schedule-conflict-dialog";

interface CreateSessionExpressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  clientName: string;
  packageId: string;
  packageName: string;
  selectedDate: string; // YYYY-MM-DD
  selectedTime: string; // HH:mm
  onSuccess?: () => void;
}

export function CreateSessionExpressDialog({
  open,
  onOpenChange,
  clientName,
  packageId,
  packageName,
  selectedDate,
  selectedTime,
  onSuccess,
}: CreateSessionExpressDialogProps) {
  const [isPending, startTransition] = useTransition();
  const { warnings, bypassedCodes, handleWarning, bypassWarning, closeWarning, clearWarnings } = useSessionWarnings();

  // Local editable state — synced from props when dialog opens
  const [localDate, setLocalDate] = useState(selectedDate);
  const [localTime, setLocalTime] = useState(selectedTime);

  useEffect(() => {
    if (open) {
      setLocalDate(selectedDate);
      setLocalTime(selectedTime);
      clearWarnings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedDate, selectedTime]);

  async function submitSession(extraBypassCodes: string[] = []) {
    const allBypassed = [...bypassedCodes, ...extraBypassCodes];

    startTransition(async () => {
      const result = await createSession({
        packageId,
        sessionDate: localDate,
        sessionTime: localTime,
        status: "Pendiente",
        skipWarningCodes: allBypassed.length > 0 ? allBypassed : undefined,
      });

      if (!result.success && result.warning) {
        handleWarning(result.warning);
        return;
      }

      if (!result.success) {
        toast.error(result.error || "Ocurrió un error al agendar.");
        return;
      }

      toast.success("Cita agendada correctamente");
      clearWarnings();
      onOpenChange(false);
      onSuccess?.();
    });
  }

  function handleBypassAndResubmit(code: string) {
    bypassWarning(code);
    submitSession([code]);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(newOpen) => {
        if (!newOpen) clearWarnings();
        if (!isPending) onOpenChange(newOpen);
      }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirmar Cita</DialogTitle>
            <DialogDescription>
              Agendar sesión rápidamente
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-y-3.5 py-2 text-sm">
            <div className="grid grid-cols-[100px_1fr] items-center gap-2 min-h-8">
              <span className="font-semibold text-muted-foreground">Paciente:</span>
              <span className="font-medium text-foreground">{clientName}</span>
            </div>
            <div className="grid grid-cols-[100px_1fr] items-center gap-2 min-h-8">
              <span className="font-semibold text-muted-foreground">Paquete:</span>
              <span className="font-medium text-foreground">{packageName}</span>
            </div>
            <div className="grid grid-cols-[100px_1fr] items-center gap-2">
              <span className="font-semibold text-muted-foreground">Fecha:</span>
              <Input
                type="date"
                value={localDate}
                onChange={(e) => setLocalDate(e.target.value)}
                disabled={isPending}
                className="h-8 text-sm"
              />
            </div>
            <div className="grid grid-cols-[100px_1fr] items-center gap-2">
              <span className="font-semibold text-muted-foreground">Hora:</span>
              <Input
                type="time"
                value={localTime}
                onChange={(e) => setLocalTime(e.target.value)}
                disabled={isPending}
                className="h-8 text-sm"
              />
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button
              variant="outline"
              onClick={() => {
                clearWarnings();
                onOpenChange(false);
              }}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <LoadingButton
              onClick={() => submitSession()}
              loading={isPending}
              loadingText="Agendando..."
            >
              Confirmar Cita
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Warning: Cita pendiente existente */}
      {warnings.pending && (
        <ConfirmPendingSessionDialog
          open={!!warnings.pending}
          onOpenChange={(isOpen) => { if (!isOpen) closeWarning("pending"); }}
          onConfirm={() => handleBypassAndResubmit(APP_ERROR_CODES.PENDING_SESSION_EXISTS)}
          existingSession={{ date: warnings.pending.date }}
        />
      )}

      {/* Warning: Empalme de horario */}
      {warnings.conflict && (
        <ConfirmScheduleConflictDialog
          open={!!warnings.conflict}
          onOpenChange={(isOpen) => { if (!isOpen) closeWarning("conflict"); }}
          onConfirm={() => handleBypassAndResubmit(APP_ERROR_CODES.SCHEDULE_CONFLICT)}
          conflictingSession={warnings.conflict}
        />
      )}
    </>
  );
}
