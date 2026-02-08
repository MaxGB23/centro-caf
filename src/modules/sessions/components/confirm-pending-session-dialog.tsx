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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive dark:text-yellow-300">
            <AlertTriangle className="h-5 w-5" />
            <DialogTitle className="text-foreground">
              Ya existe una cita pendiente
            </DialogTitle>
          </div>
          <DialogDescription className="text-base" asChild>
            {/* <div>
              <p>
                El cliente ya tiene una sesión agendada para el{" "}
                <strong className="text-foreground">
                  {formatSessionDateFull(sessionDate)}
                </strong>{" "}
                a las{" "}
                <strong className="text-foreground">
                  {formatSessionTime12h(sessionDate)}
                </strong>
                .
              </p>
              <p>
                Crear múltiples sesiones pendientes puede generar confusión en la
                agenda.
              </p>
              <p className="font-medium text-foreground pt-2">
                ¿Estás seguro de que deseas agendar otra?
              </p>
            </div> */}
            <div className="space-y-4 py-4">
              {/* <p className="text-sm font-medium text-muted-foreground">Cita existente:</p> */}

              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-primary" />
                  <span className="font-medium text-destructive">{formatSessionDateFull(sessionDate)}</span>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <span className="font-medium text-destructive">Hora: {formatSessionTime12h(sessionDate)}</span>
                </div>
              </div>

              <DialogDescription className="text-sm leading-relaxed dark:brightness-125">
                Crear múltiples sesiones pendientes puede generar confusión en la agenda y
                dificultar la gestión de citas.
              </DialogDescription>

              <p className="text-sm text-foreground font-medium pt-2">
                ¿Estás seguro de que deseas agendar otra sesión?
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
            className="bg-blue-500 hover:bg-blue-600 text-white border-blue-500"
          >
            Crear de todas formas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
