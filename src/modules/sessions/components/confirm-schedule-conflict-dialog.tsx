"use client";

import { AlertTriangle, Calendar, Clock, UserIcon } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { formatSessionDateFull, formatSessionTime12h } from "@/shared/utils/format";

interface ConfirmScheduleConflictDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  conflictingSession: {
    date: Date | string;
    clientName: string;
  };
}

export function ConfirmScheduleConflictDialog({
  open,
  onOpenChange,
  onConfirm,
  conflictingSession,
}: ConfirmScheduleConflictDialogProps) {
  const sessionDate = new Date(conflictingSession.date);

  const title = "Horario ocupado";
  const description = "Existe un empalme de horarios en la agenda. Forzar esta acción creará un double booking (doble agendamiento) para este bloque.";
  const confirmText = "¿Estás seguro de que deseas forzar el empalme?"
  const action = "Forzar de todas formas";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive dark:text-yellow-300">
            <AlertTriangle className="h-5 w-5" />
            <DialogTitle className="text-foreground">
              {title}
            </DialogTitle>
          </div>
          <DialogDescription className="text-base" asChild>

            <div className="space-y-4 py-4">
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <UserIcon className="size-5 text-primary" />
                  <span className="font-medium text-destructive dark:brightness-115">Paciente: {conflictingSession.clientName}</span>
                </div>

                <div className="flex items-center gap-3">
                  <Calendar className="size-5 text-primary" />
                  <span className="font-medium text-foreground">{formatSessionDateFull(sessionDate)}</span>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="size-5 text-primary" />
                  <span className="font-medium text-foreground">Hora: {formatSessionTime12h(sessionDate)}</span>
                </div>
              </div>

              <DialogDescription className="text-sm leading-relaxed dark:brightness-125">
                {description}
              </DialogDescription>

              <p className="text-sm text-foreground font-medium pt-2">
                {confirmText}
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
