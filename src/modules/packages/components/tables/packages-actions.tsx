"use client";

import {
  CalendarCheck,
  DollarSign,
  Edit,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";

import { DeletePackageDialog } from "@/modules/packages/components/delete-package-dialog";
import { EditPackageDialog } from "@/modules/packages/components/edit-package-dialog";
import { CreatePaymentDialog } from "@/modules/payments/components/create-payment-dialog";
import { CreateSessionDialog } from "@/modules/sessions/components/create-session-dialog";

import { PackageRow } from "./types";

interface PackageActionsProps {
  pkg: PackageRow;
}

export function PackageActions({ pkg }: PackageActionsProps) {
  const [openAddPayment, setOpenAddPayment] = useState(false);
  const [openAddSession, setOpenAddSession] = useState(false);
  const [openEditPackage, setOpenEditPackage] = useState(false);
  const [openDeletePackage, setOpenDeletePackage] = useState(false);

  return (
    <div className="text-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Abrir menú</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setOpenAddPayment(true)}>
            <DollarSign className="mr-2 h-4 w-4 text-green-600 dark:text-green-300" />
            Agregar pago
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={pkg.sessionsCompleted >= pkg.sessionsTotal}
            onClick={() => {
              if (pkg.sessionsCompleted >= pkg.sessionsTotal) return;
              setOpenAddSession(true);
            }}
          >
            <CalendarCheck className="mr-2 h-4 w-4 text-blue-500 dark:text-blue-300" />
            Agregar asistencia
            {pkg.sessionsCompleted >= pkg.sessionsTotal && (
              <span className="ml-2 text-xs text-muted-foreground">
                (Límite alcanzado)
              </span>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenEditPackage(true)}>
            <Edit className="mr-2 h-4 w-4 text-blue-500 dark:text-blue-300" />
            Editar paquete
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setOpenDeletePackage(true)}
          >
            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
            Eliminar paquete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CreatePaymentDialog
        packageId={pkg.id}
        open={openAddPayment}
        onOpenChange={setOpenAddPayment}
      />

      <CreateSessionDialog
        packageId={pkg.id}
        open={openAddSession}
        onOpenChange={setOpenAddSession}
      />

      <EditPackageDialog
        package={pkg}
        open={openEditPackage}
        onOpenChange={setOpenEditPackage}
      />

      <DeletePackageDialog
        packageId={pkg.id}
        open={openDeletePackage}
        onOpenChange={setOpenDeletePackage}
      />
    </div>
  );
}
