"use client";

import { CalendarCheck, DollarSign, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import { useQueryStates, parseAsString } from "nuqs";

import { Button } from "@/core/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import { Label } from "@/core/ui/label";

import { CreatePackageDialog } from "@/modules/packages/components/create-package-dialog";
import { CreatePaymentDialog } from "@/modules/payments/components/create-payment-dialog";
import { CreateSessionDialog } from "@/modules/sessions/components/create-session-dialog";
import { useSessionStatus } from "@/modules/sessions/hooks/use-session-status";
import { formatCurrency } from "@/shared/utils/format";
import type { PackageDefinitionPrisma } from "@/modules/package-definitions/schemas";

import { NextSessionDisplay } from "./next-session-display";

interface ClientSummaryProps {
  client: {
    id: string;
    activePackage: {
      id: string;
      type: string;

      // Legacy but kept for compatibility if needed elsewhere, though we switch here
      sessionsRemaining: number;
      sessionsTotal: number;
      currentDebt: number;
      nextSessionDate: Date | null;
      nextSessionId?: string | null;

      // ✅ New fields
      completedSessions: number;
      availableSlots: number;
    } | null;
  };
  packageDefinitions: PackageDefinitionPrisma[];
}

export function ClientSummary({ client, packageDefinitions }: ClientSummaryProps) {
  const [openAddPackage, setOpenAddPackage] = useState(false);
  const [openAddPayment, setOpenAddPayment] = useState(false);
  const [openAddSession, setOpenAddSession] = useState(false);
  const [intentDate, setIntentDate] = useState<string | null>(null);
  const [intentTime, setIntentTime] = useState<string | null>(null);
  const { isPending, updateStatus } = useSessionStatus();

  // Deep Linking Navigation
  const [params, setParams] = useQueryStates({
    action: parseAsString,
    date: parseAsString,
    time: parseAsString,
  });

  useEffect(() => {
    // Check if we arrived via deep link to schedule a new session
    if (params.action === "new-session" && client.activePackage) {
      // Small timeout to allow the UI to settle before throwing the modal
      const timer = setTimeout(() => {
        setOpenAddSession(true);
        // Clear the action so closing the modal doesn't immediately reopen it on hot-reload
        setParams({ action: null });
      }, 100);
      return () => clearTimeout(timer);
    }

    // Fallback: check sessionStorage for a pending intent.
    // This covers the case where a package was just created (revalidatePath refreshes the page
    // but the URL params are lost). sessionStorage survives within the same browser tab.
    if (!params.action && client.activePackage && client.activePackage.availableSlots > 0) {
      try {
        const raw = sessionStorage.getItem("pendingSessionIntent");
        if (raw) {
          const intent = JSON.parse(raw) as { date: string; time: string; clientId: string };
          // Only apply if the intent is for this specific client
          if (intent.clientId === client.id) {
            sessionStorage.removeItem("pendingSessionIntent"); // consume it immediately
            // Set local state directly to avoid URL update race conditions
            setIntentDate(intent.date);
            setIntentTime(intent.time);
            setOpenAddSession(true);
          }
        }
      } catch {
        // sessionStorage unavailable (e.g. private mode restrictions) — fail silently
        sessionStorage.removeItem("pendingSessionIntent");
      }
    }
  }, [params.action, client.activePackage, client.id, setParams]);

  return (
    <div>
      <Card className={client.activePackage ? "h-full" : ""}>
        <CardHeader>
          <CardTitle>Resumen del paquete</CardTitle>
          <CardDescription>Estado actual del cliente</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {client.activePackage ? (
            <>
              <div>
                <Label className="text-muted-foreground text-sm">
                  Sesiones
                </Label>
                {client.activePackage.completedSessions === client.activePackage.sessionsTotal ? (
                  <p className="font-semibold mt-1 text-blue-500 dark:text-blue-300">
                    Completadas
                  </p>
                ) : (
                  <p className="font-semibold mt-1">
                    {client.activePackage.completedSessions} / {client.activePackage.sessionsTotal}
                  </p>
                )}
              </div>

              <NextSessionDisplay
                activePackage={client.activePackage}
                isPending={isPending}
                onUpdateStatus={updateStatus}
              />

              <div>
                <Label className="text-muted-foreground text-sm">
                  Adeudo actual
                </Label>
                <p
                  className={`font-semibold mt-1 ${client.activePackage.currentDebt > 0 ? "text-destructive" : "text-blue-500 dark:text-blue-300"}`}
                >
                  {client.activePackage.currentDebt === 0
                    ? "Pagado"
                    : formatCurrency(client.activePackage.currentDebt)}
                </p>
              </div>
            </>
          ) : (
            <div className="text-muted-foreground">No hay paquete activo</div>
          )}

          <div className="space-y-4">
            {client.activePackage && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setOpenAddPayment(true)}
                >
                  <DollarSign className="h-4 w-4 mr-2" />
                  <span className="hidden lg:block">Pago</span>
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setOpenAddSession(true)}
                  // ✅ Disable only if NO available slots (Full with Asistida + Pendiente)
                  disabled={client.activePackage.availableSlots <= 0}
                >
                  <CalendarCheck className="h-4 w-4 mr-2" />
                  {client.activePackage.availableSlots <= 0 ? (
                    <span className="hidden lg:block">Sin cupo</span>
                  ) : (
                    <span className="hidden lg:block">Sesión</span>
                  )}
                </Button>
              </div>
            )}
            <Button className="w-full" onClick={() => setOpenAddPackage(true)}>
              <Plus className="size-4 mr-2" />
              <span className="hidden lg:block">
                {client.activePackage ? "Paquete adicional" : "Nuevo paquete"}
              </span>
              <span className="block lg:hidden">Paquete</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <CreatePackageDialog
        clientId={client.id}
        open={openAddPackage}
        onOpenChange={setOpenAddPackage}
        availablePackages={packageDefinitions}
      />

      {client.activePackage && (
        <>
          <CreatePaymentDialog
            packageId={client.activePackage.id}
            open={openAddPayment}
            onOpenChange={setOpenAddPayment}
          />

          <CreateSessionDialog
            packageId={client.activePackage.id}
            open={openAddSession}
            onOpenChange={(isOpen) => {
              setOpenAddSession(isOpen);
              if (!isOpen) {
                setIntentDate(null);
                setIntentTime(null);
                // Also clear url params if they were used
                setParams({ action: null, date: null, time: null });
              }
            }}
            initialDate={intentDate || params.date}
            initialTime={intentTime || params.time}
          />
        </>
      )}
    </div>
  );
}
