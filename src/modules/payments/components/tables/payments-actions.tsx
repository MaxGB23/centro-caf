"use client";

import { Edit, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";

import { DeletePaymentDialog } from "../delete-payment-dialog";
import { EditPaymentDialog } from "../edit-payment-dialog";
import { PaymentRow } from "./types";

interface PaymentActionsProps {
  payment: PaymentRow;
}

export function PaymentActions({ payment }: PaymentActionsProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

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
          <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
            <Edit className="mr-2 h-4 w-4 text-blue-500 dark:text-blue-300" />
            Editar pago
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive focus:text-destructive dark:brightness-115"
            onClick={() => setIsDeleteDialogOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
            Eliminar pago
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditPaymentDialog
        payment={payment}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
      />

      <DeletePaymentDialog
        paymentId={payment.id}
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      />
    </div>
  );
}
