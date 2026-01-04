"use client"

import { Card, CardHeader, CardTitle, CardContent } from "@/core/ui/card";
import { formatCurrency, formatCurrentMonth } from "@/shared/utils/format";
import { Calendar, TrendingUp, History, RefreshCcw } from "lucide-react";
import { ChartBarMultiple } from "@/modules/clients/components/chart-bar-multiple";
import { useState } from "react";
import { getHistoricalAnalyticsAction } from "@/modules/clients/actions/get-chart-data-action";
import { Button } from "@/core/ui/button";

interface AnalyticsViewProps {
  initialStats: {
    monthlyEarnings: number;
    threeMonthsEarnings: number;
  };
  initialChartData: { date: string; ganancias: number; pacientes: number }[];
}

export function AnalyticsView({ initialStats, initialChartData }: AnalyticsViewProps) {
  const [historicalEarnings, setHistoricalEarnings] = useState<number | null>(null);
  const [loadingHistorical, setLoadingHistorical] = useState(false);

  const fetchHistorical = async () => {
    setLoadingHistorical(true);
    try {
      const data = await getHistoricalAnalyticsAction();
      setHistoricalEarnings(data.historicalEarnings);
    } catch (error) {
      console.error("Error fetching historical analytics:", error);
    } finally {
      setLoadingHistorical(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-col gap-2 px-2">
        <h1 className="text-3xl font-bold tracking-tight">Analíticas</h1>
        <p className="text-muted-foreground">Resumen financiero y métricas de crecimiento</p>
      </div>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-10 ">
        {/* Left side */}
        <div className="md:col-span-7">
          <ChartBarMultiple initialData={initialChartData} />
        </div>

        {/* Right side */}
        <div className="md:col-span-3 grid grid-cols-1 gap-4 w-full">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Ganancias de {formatCurrentMonth()}
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-4">{formatCurrency(initialStats.monthlyEarnings)}</div>
              <p className="text-xs text-muted-foreground">
                Ingresos del mes actual
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Últimos 3 meses
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-4">{formatCurrency(initialStats.threeMonthsEarnings)}</div>
              <p className="text-xs text-muted-foreground">
                Ingresos del trimestre
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Histórico total
              </CardTitle>
              <History className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {historicalEarnings !== null ? (
                <div className="text-2xl font-bold">{formatCurrency(historicalEarnings)}</div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2 bg-blue-400 hover:bg-blue-500 hover:text-white text-white dark:bg-indigo-500 dark:hover:bg-indigo-600 "
                  onClick={fetchHistorical}
                  disabled={loadingHistorical}
                >
                  <RefreshCcw className={`h-4 w-4 ${loadingHistorical ? 'animate-spin' : ''}`} />
                  {loadingHistorical ? 'Calculando...' : 'Calcular'}
                </Button>
              )}
              <p className="text-xs text-muted-foreground mt-3">
                Ganancias totales
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
