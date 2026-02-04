"use client";

import { Button } from "@/core/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";

import { columns } from "./payments-columns";

import { PaymentRow } from "./types";

interface PaymentsListProps {
  clientId: string;
  payments: PaymentRow[];
}

export function PaymentsList({
  payments,
  onShowAll,
  isLoadingMore = false,
  showLoadMore = false,
}: PaymentsListProps & {
  onShowAll: () => void;
  isLoadingMore?: boolean;
  showLoadMore?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de pagos</CardTitle>
        <CardDescription>
          Todos los pagos realizados por el cliente
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SimpleDataTable
          data={payments}
          columns={columns}
          emptyMessage="No hay pagos registrados"
          showBorder={false}

        />

        {showLoadMore && (
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              onClick={onShowAll}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? "Cargando..." : "Mostrar todo el historial"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
