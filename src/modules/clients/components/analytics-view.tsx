import { Card, CardHeader, CardTitle, CardContent } from "@/core/ui/card";
import { formatCurrency } from "@/shared/utils/format";
import { Calendar, TrendingUp, History } from "lucide-react";
import { ChartAreaInteractive } from "@/modules/clients/components/chart-area-interactive";
import { ChartBarMultiple } from "@/modules/clients/components/chart-bar-multiple";

interface AnalyticsViewProps {
  stats: {
    monthlyEarnings: number;
    threeMonthsEarnings: number;
    historicalEarnings: number;
  };
  chartData: {
    date: string;
    ganancias: number;
    pacientes: number;
  }[];
}

export function AnalyticsView({ stats, chartData }: AnalyticsViewProps) {
  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <div className="flex flex-col gap-2 px-2">
        <h1 className="text-3xl font-bold tracking-tight">Analíticas</h1>
        <p className="text-muted-foreground">Resumen financiero y métricas de crecimiento</p>
      </div>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-6 ">
        {/* Left side */}
        <div className="md:col-span-4">
          <ChartBarMultiple className="" chartData={chartData} />
        </div>
        {/* Right side */}
        <div className="grid grid-cols-1 md:col-span-2 gap-4 w-full">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Ganancias del mes {new Date().toLocaleDateString('es-MX', { month: 'long' })}
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.monthlyEarnings)}</div>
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
              <div className="text-2xl font-bold">{formatCurrency(stats.threeMonthsEarnings)}</div>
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
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.historicalEarnings)}</div>
              <p className="text-xs text-muted-foreground">
                Total acumulado desde el inicio
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
