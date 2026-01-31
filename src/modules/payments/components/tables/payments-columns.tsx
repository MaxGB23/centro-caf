"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Calendar, Edit, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";
import { packageNames } from "@/shared/constants/packages";
import { formatCurrency, formatPaymentDate } from "@/shared/utils/format";

import { DeletePaymentDialog } from "../delete-payment-dialog";
import { EditPaymentDialog } from "../edit-payment-dialog";

export type Payment = {
  id: string;
  date: Date;
  amount: number;
  method: string;
  packageId: string;
  packageType: string;
  notes: string | null;
};

export const columns: ColumnDef<Payment>[] = [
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
    header: "Paquete relacionado",
    cell: ({ row }) => {
      const type = row.getValue("packageType") as string;
      return <div>{packageNames[type] || type}</div>;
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
    cell: ({ row }) => {
      const payment = row.original;
      const [openEditPayment, setOpenEditPayment] = useState(false);
      const [openDeletePayment, setOpenDeletePayment] = useState(false);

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
              <DropdownMenuItem onClick={() => setOpenEditPayment(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Editar pago
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setOpenDeletePayment(true)}
              >
                <Trash2 className="mr-2 h-4 w-4 text-destructive" />
                Eliminar pago
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <EditPaymentDialog
            payment={payment}
            open={openEditPayment}
            onOpenChange={setOpenEditPayment}
          />

          <DeletePaymentDialog
            paymentId={payment.id}
            open={openDeletePayment}
            onOpenChange={setOpenDeletePayment}
          />
        </div>
      );
    },
  },
];
