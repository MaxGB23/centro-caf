"use client";

import { CalendarCheck, DollarSign, Plus } from "lucide-react";
import { Card, CardContent } from "@/core/ui/card";

import { formatCurrency } from "@/shared/utils/format";

interface HistorySummaryProps {
  totalEarnings: number;
  totalSessions: number;
  totalPackages: number;
}

export function HistorySummary({
  totalEarnings,
  totalSessions,
  totalPackages,
}: HistorySummaryProps) {
  return (
    <Card className="bg-muted/30">
      <CardContent className="p-6">
        <div className="grid gap-16 md:grid-cols-3 md:gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-full">
              <DollarSign className="size-8 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">
                Ganancias totales
              </p>
              <p className="text-2xl font-bold">
                {formatCurrency(totalEarnings)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <CalendarCheck className="size-8 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">
                Total de sesiones
              </p>
              <p className="text-2xl font-bold">
                {totalSessions} {totalSessions === 1 ? "sesión" : "sesiones"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-full">
              <Plus className="size-8 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">
                Paquetes adquiridos
              </p>
              <p className="text-2xl font-bold">
                {totalPackages} {totalPackages === 1 ? "paquete" : "paquetes"}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
