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

      <div className="grid gap-4 grid-cols-1 md:grid-cols-6 ">
        {/* Left side */}
        <div className="md:col-span-4">
          <ChartBarMultiple initialData={initialChartData} />
        </div>

        {/* Right side */}
        <div className="grid grid-cols-1 md:col-span-2 gap-4 w-full">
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
                Ingresos del trimestre (90 días)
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
                  className="w-full flex items-center gap-2"
                  onClick={fetchHistorical}
                  disabled={loadingHistorical}
                >
                  <RefreshCcw className={`h-4 w-4 ${loadingHistorical ? 'animate-spin' : ''}`} />
                  {loadingHistorical ? 'Calculando...' : 'Calcular histórico'}
                </Button>
              )}
              <p className="text-xs text-muted-foreground mt-4">
                Total acumulado desde el inicio
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
