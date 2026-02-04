"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Calendar } from "lucide-react";

import { type PackageType } from "@/modules/packages/schemas";
import { packageNames } from "@/shared/constants/packages";
import { formatCurrency, formatPaymentDate } from "@/shared/utils/format";

import { PaymentActions } from "./payments-actions";
import { PaymentRow } from "./types";

export const columns: ColumnDef<PaymentRow>[] = [
  {
    accessorKey: "date",
    header: "Fecha",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        {formatPaymentDate(row.getValue("date"))}
      </div>
    ),
  },
  {
    accessorKey: "amount",
    header: "Monto",
    cell: ({ row }) => (
      <div className="font-semibold text-green-600 dark:text-green-400">
        {formatCurrency(row.getValue("amount"))}
      </div>
    ),
  },
  {
    accessorKey: "method",
    header: "Método",
  },
  {
    accessorKey: "packageType",
    header: "Paquete",
    cell: ({ row }) => {
      const type = row.getValue("packageType") as PackageType;
      return <div>{packageNames[type] || "No especificado"}</div>;
    },
  },
  {
    accessorKey: "notes",
    header: "Notas",
    cell: ({ row }) => {
      const notes = row.getValue("notes") as string | null;
      return <div className="text-muted-foreground">{notes || "—"}</div>;
    },
  },
  {
    id: "actions",
    header: () => <div className="text-center">Acciones</div>,
    cell: ({ row }) => <PaymentActions payment={row.original} />,
  },
];
