"use client";

import { IconCircleCheckFilled, IconXboxXFilled } from "@tabler/icons-react";
import { type ColumnDef } from "@tanstack/react-table";
import { CircleCheckBig } from "lucide-react";

import { cn } from "@/core/utils";
import { Badge } from "@/core/ui/badge";

import type { PackageDefinitionPrisma } from "@/modules/package-definitions/schemas";
import { formatCurrency, formatPackageDate } from "@/shared/utils/format";

import { PackageActions } from "./packages-actions";
import { PackageRow } from "./types";

export const getColumns = (
  packageDefinitions: PackageDefinitionPrisma[] = []
): ColumnDef<PackageRow>[] => [
    {
      accessorKey: "type",
      header: "Tipo de paquete",
      cell: ({ row }) => {
        const type = row.getValue("type") as string;
        const def = packageDefinitions.find((d) => d.id === type);
        const name = def ? def.name : type;

        return <div className="font-medium p-4 pl-0">{name}</div>;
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
        <div className="text-center">
          {formatPackageDate(row.getValue("startDate"))}
        </div>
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
      cell: ({ row }) => (
        <PackageActions
          pkg={row.original}
          packageDefinitions={packageDefinitions}
        />
      ),
    },
  ];
