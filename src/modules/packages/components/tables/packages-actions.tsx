"use client";

import {
  CalendarCheck,
  CircleCheckBig,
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
import { TerminatePackageDialog } from "@/modules/packages/components/terminate-package-dialog";
import { CreatePaymentDialog } from "@/modules/payments/components/create-payment-dialog";
import { CreateSessionDialog } from "@/modules/sessions/components/create-session-dialog";

import type { PackageDefinitionPrisma } from "@/modules/package-definitions/schemas";
import { PackageRow } from "./types";

interface PackageActionsProps {
  pkg: PackageRow;
  packageDefinitions?: PackageDefinitionPrisma[];
}

export function PackageActions({
  pkg,
  packageDefinitions,
}: PackageActionsProps) {
  const [openAddPayment, setOpenAddPayment] = useState(false);
  const [openAddSession, setOpenAddSession] = useState(false);
  const [openEditPackage, setOpenEditPackage] = useState(false);
  const [openTerminatePackage, setOpenTerminatePackage] = useState(false);
  const [openDeletePackage, setOpenDeletePackage] = useState(false);

  const isTerminated = pkg.status === "Terminado";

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
          {!isTerminated && (
            <DropdownMenuItem
              onClick={() => setOpenTerminatePackage(true)}
            >
              <CircleCheckBig className="mr-2 size-4 text-green-500 dark:text-green-300" />
              Finalizar paquete
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => setOpenAddPayment(true)}>
            <DollarSign className="mr-2 size-4" />
            Agregar pago
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={pkg.sessionsUsed >= pkg.sessionsTotal || isTerminated}
            onClick={() => {
              if (pkg.sessionsUsed >= pkg.sessionsTotal || isTerminated) return;
              setOpenAddSession(true);
            }}
          >
            <CalendarCheck className="mr-2 size-4" />
            <div>
              Agregar asistencia

              {isTerminated ? (
                <span className="ml-2 text-xs text-muted-foreground">
                  (Paquete finalizado)
                </span>
              ) :
                pkg.sessionsUsed >= pkg.sessionsTotal && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    (Límite alcanzado)
                  </span>
                )

              }
            </div>

          </DropdownMenuItem>




          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setOpenEditPackage(true)}>
            <Edit className="mr-2 size-4 text-blue-500 dark:text-blue-300" />
            Editar paquete
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive focus:text-destructive dark:brightness-115"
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
        availablePackages={packageDefinitions}
      />

      <TerminatePackageDialog
        packageId={pkg.id}
        open={openTerminatePackage}
        onOpenChange={setOpenTerminatePackage}
      />

      <DeletePackageDialog
        packageId={pkg.id}
        open={openDeletePackage}
        onOpenChange={setOpenDeletePackage}
      />
    </div>
  );
}
