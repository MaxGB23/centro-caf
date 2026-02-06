"use client";

import { CalendarCheck, DollarSign, Plus } from "lucide-react";
import { useState } from "react";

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

import { NextSessionDisplay } from "./next-session-display";

interface ClientSummaryProps {
  client: {
    id: string;
    activePackage: {
      id: string;
      type: string;
      sessionsRemaining: number;
      sessionsTotal: number;
      currentDebt: number;
      nextSessionDate: Date | null;
      nextSessionId?: string | null;
    } | null;
  };
}

export function ClientSummary({ client }: ClientSummaryProps) {
  const [openAddPackage, setOpenAddPackage] = useState(false);
  const [openAddPayment, setOpenAddPayment] = useState(false);
  const [openAddSession, setOpenAddSession] = useState(false);
  const { isPending, updateStatus } = useSessionStatus();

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
                {client.activePackage.sessionsRemaining === 0 ? (
                  <p className="font-semibold mt-1 text-blue-500 dark:text-blue-300">
                    Completadas
                  </p>
                ) : (
                  <p className="font-semibold mt-1">
                    {client.activePackage.sessionsTotal -
                      client.activePackage.sessionsRemaining}{" "}
                    / {client.activePackage.sessionsTotal}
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
                  disabled={client.activePackage.sessionsRemaining === 0}
                >
                  <CalendarCheck className="h-4 w-4 mr-2" />
                  {client.activePackage.sessionsRemaining <= 0 ? (
                    <span className="hidden lg:block">Completadas</span>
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
            onOpenChange={setOpenAddSession}
          />
        </>
      )}
    </div>
  );
}
