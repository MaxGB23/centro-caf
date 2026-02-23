"use client";

import { AlertTriangle, Calendar, Clock } from "lucide-react";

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

interface ConfirmPendingSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  existingSession: {
    date: Date | string;
  };
}

export function ConfirmPendingSessionDialog({
  open,
  onOpenChange,
  onConfirm,
  existingSession,
}: ConfirmPendingSessionDialogProps) {
  const sessionDate = new Date(existingSession.date);

  const title = "Ya hay una cita para este paciente";
  const description = "Crear múltiples sesiones pendientes puede generar confusión en la agenda y dificultar la gestión de citas.";
  const confirmText = "¿Estás seguro de que deseas agendar otra sesión?"
  const action = "Crear de todas formas";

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
                  <Calendar className="size-5 text-primary" />
                  <span className="font-medium text-destructive dark:brightness-115">{formatSessionDateFull(sessionDate)}</span>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="size-5 text-primary" />
                  <span className="font-medium text-destructive dark:brightness-115">Hora: {formatSessionTime12h(sessionDate)}</span>
                </div>
              </div>

              <DialogDescription className="text-sm leading-relaxed dark:brightness-125 text-left">
                {description}
              </DialogDescription>

              <p className="text-sm text-foreground font-medium pt-2 text-left">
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
            className="bg-blue-500 hover:bg-blue-600 text-white"
          >
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
