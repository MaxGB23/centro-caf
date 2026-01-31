"use client";

import { IconCircleCheckFilled, IconXboxXFilled } from "@tabler/icons-react";
import { ColumnDef } from "@tanstack/react-table";
import {
  CalendarCheck,
  CircleCheckBig,
  DollarSign,
  Edit,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import { cn } from "@/core/utils";
import { Badge } from "@/core/ui/badge";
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
import { type PackageStatus, type PackageType } from "@/modules/packages/schemas";
import { CreatePaymentDialog } from "@/modules/payments/components/create-payment-dialog";
import { CreateSessionDialog } from "@/modules/sessions/components/create-session-dialog";

import { packageNames } from "@/shared/constants/packages";
import { formatCurrency, formatPackageDate } from "@/shared/utils/format";

export type Package = {
  id: string;
  type: PackageType;
  cost: number;
  paid: number;
  debt: number;
  sessionsCompleted: number;
  sessionsTotal: number;
  startDate: Date;
  status: PackageStatus;
};

export const getColumns = (clientId: string): ColumnDef<Package>[] => [
  {
    accessorKey: "type",
    header: "Tipo de paquete",
    cell: ({ row }) => {
      const type = row.getValue("type") as PackageType;
      return (
        <div className="font-medium p-4 pl-0">
          {packageNames[type] || type}
        </div>
      );
    },
  },
  {
    accessorKey: "cost",
    header: "Costo",
    cell: ({ row }) => formatCurrency(row.getValue("cost")),
  },
  {
    accessorKey: "paid",
    header: "Pagado",
    cell: ({ row }) => (
      <div className="text-green-600 dark:text-green-400 font-semibold">
        {formatCurrency(row.getValue("paid"))}
      </div>
    ),
  },
  {
    accessorKey: "debt",
    header: "Adeudo",
    cell: ({ row }) => {
      const debt = row.getValue("debt") as number;
      return (
        <div
          className={
            debt > 0
              ? "text-destructive font-medium"
              : "font-medium text-blue-500 dark:text-blue-300"
          }
        >
          {debt === 0 ? "Pagado" : formatCurrency(debt)}
        </div>
      );
    },
  },
  {
    accessorKey: "sessions",
    header: () => <div className="text-center">Sesiones</div>,
    cell: ({ row }) => {
      const pkg = row.original;
      return (
        <div className="text-center">
          {pkg.sessionsCompleted} / {pkg.sessionsTotal}
        </div>
      );
    },
  },
  {
    accessorKey: "startDate",
    header: () => <div className="text-center">Fecha de Inicio</div>,
    cell: ({ row }) => (
      <div className="text-center">{formatPackageDate(row.getValue("startDate"))}</div>
    ),
  },
  {
    accessorKey: "status",
    header: () => <div className="pl-4">Estado del paquete</div>,
    cell: ({ row }) => {
      const pkg = row.original;
      const isActive = pkg.status === "Activo";
      const isFinished = pkg.status === "Terminado";
      const hasDebt = pkg.cost - pkg.paid > 0;

      // Estado del Paquete
      const StatusIcon = isActive ? IconCircleCheckFilled : CircleCheckBig;

      // Estado de Pago
      const PaymentIcon = hasDebt ? IconXboxXFilled : IconCircleCheckFilled;

      return (
        <div className="flex gap-2">
          <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
            <StatusIcon
              className={cn({
                "text-green-500 dark:text-emerald-400": isActive,
                "": isFinished,
              })}
            />
            {pkg.status}
          </Badge>

          <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
            <PaymentIcon
              className={cn({
                "text-blue-500 dark:text-cyan-400": !hasDebt,
                "text-destructive dark:text-pink-500": hasDebt,
              })}
            />
            {hasDebt ? "Adeudo" : "Pagado"}
          </Badge>
        </div>
      );
    },
  },
  {
    id: "actions",
    header: () => <div className="text-center">Acciones</div>,
    cell: ({ row }) => {
      const pkg = row.original;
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
                <DollarSign className="mr-2 h-4 w-4" />
                Agregar pago
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={pkg.sessionsCompleted >= pkg.sessionsTotal}
                onClick={() => {
                  if (pkg.sessionsCompleted >= pkg.sessionsTotal) return;
                  setOpenAddSession(true);
                }}
              >
                <CalendarCheck className="mr-2 h-4 w-4" />
                Agregar asistencia
                {pkg.sessionsCompleted >= pkg.sessionsTotal && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    (Límite alcanzado)
                  </span>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenEditPackage(true)}>
                <Edit className="mr-2 h-4 w-4" />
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
            clientId={clientId}
            open={openEditPackage}
            onOpenChange={setOpenEditPackage}
          />

          <DeletePackageDialog
            packageId={pkg.id}
            clientId={clientId}
            open={openDeletePackage}
            onOpenChange={setOpenDeletePackage}
          />
        </div>
      );
    },
  },
];
