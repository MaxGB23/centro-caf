"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, PackageX } from "lucide-react";
import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";

interface NoPackageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  clientName: string;
  reason: "NO_PACKAGE" | "PACKAGE_FULL";
  selectedDateStr: string | null;
  selectedTimeStr: string | null;
}

const CONTENT = {
  NO_PACKAGE: {
    title: "Sin paquete activo",
    description:
      "Este paciente no cuenta con un paquete activo. Para poder agendar una sesión, primero asígnale un nuevo paquete en su perfil.",
    icon: PackageX,
  },
  PACKAGE_FULL: {
    title: "Paquete sin cupo disponible",
    description:
      "El paquete activo de este paciente ya no tiene sesiones disponibles. Para agendar, cancela una sesión existente o crea un nuevo paquete en su perfil.",
    icon: AlertTriangle,
  },
};

export function NoPackageDialog({
  open,
  onOpenChange,
  clientId,
  clientName,
  reason,
  selectedDateStr,
  selectedTimeStr,
}: NoPackageDialogProps) {
  const router = useRouter();
  const { title, description, icon: Icon } = CONTENT[reason];

  const handleGoToProfile = () => {
    onOpenChange(false);

    // Save the session intent to sessionStorage so it survives intermediate actions
    // (like creating a new package or cancelling a session).
    if (selectedDateStr && selectedTimeStr) {
      sessionStorage.setItem(
        "pendingSessionIntent",
        JSON.stringify({ date: selectedDateStr, time: selectedTimeStr, clientId })
      );
    }

    if (reason === "NO_PACKAGE") {
      // Include params in URL as primary source (sessionStorage is the fallback)
      router.push(
        `/dashboard/cliente/${clientId}?action=new-session&date=${selectedDateStr}&time=${selectedTimeStr}`
      );
    } else {
      // PACKAGE_FULL: land on profile without triggering the create-session modal
      router.push(`/dashboard/cliente/${clientId}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive dark:text-yellow-300">
            <Icon className="h-5 w-5" />
            <DialogTitle className="text-foreground">{title}</DialogTitle>
          </div>
        </DialogHeader>

        <DialogDescription asChild>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description}
            </p>
            <div className="bg-muted/50 rounded-md px-3 py-2 text-sm font-medium text-foreground">
              Paciente: {clientName}
            </div>
          </div>
        </DialogDescription>

        <DialogFooter className="gap-2 mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleGoToProfile}>
            Ir al perfil del cliente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
