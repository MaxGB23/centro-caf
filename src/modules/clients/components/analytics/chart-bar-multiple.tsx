"use client";

import * as React from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/core/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/core/ui/toggle-group";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  formatChartDate,
  formatChartMonth,
  formatChartQuincena,
  formatChartWeek,
} from "@/shared/utils/format";

// import { chartData } from "@/modules/clients/data/chart-data"

export const description = "A multiple bar chart with filters";

const chartConfig = {
  ganancias: {
    label: "Ganancias",
    color: "var(--chart-4)",
  },
  pacientes: {
    label: "Pacientes",
    color: "var(--chart-5)",
  },
} satisfies ChartConfig;

import { getChartDataAction } from "@/modules/clients/queries/analytics/get-chart-data";

interface ChartBarMultipleProps {
  className?: string;
  initialData?: { date: string; ganancias: number; pacientes: number }[];
}

export function ChartBarMultiple({
  className,
  initialData,
}: ChartBarMultipleProps) {
  const isMobile = useIsMobile();
  const [timeRange, setTimeRange] = React.useState("30d");
  const [data, setData] = React.useState<
    { date: string; ganancias: number; pacientes: number }[]
  >(initialData || []);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (initialData) {
      setData(initialData);
    }
  }, [initialData]);

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("30d");
    }
  }, [isMobile]);

  React.useEffect(() => {
    // Skip fetch if we have initialData and we are on the default range (30d)
    // AND the data hasn't been changed yet (e.g. first render)
    // Actually, simpler logic: if timeRange is 30d and we *have* data (which might be initial),
    // we technically don't need to refetch unless we think it's stale.
    // But since this runs on mount, we want to prevent the mount fetch.

    // NOTE: This useEffect runs on mount (timeRange='30d').
    // If we passed initialData, we don't want to re-fetch "30d" immediately.

    if (timeRange === "30d" && initialData && data === initialData) {
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      const days = timeRange === "30d" ? 30 : timeRange === "90d" ? 90 : 365;
      try {
        const result = await getChartDataAction(days);
        setData(result);
      } catch (error) {
        console.error("Chart fetch failed", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [timeRange]);

  const chartDataProcessed = data;

  return (
    <Card className={`flex flex-col ${className}`}>
      <CardHeader>
        <CardTitle className="hidden md:block">
          Ganancias y Pacientes Activos
        </CardTitle>
        <CardTitle className="md:hidden">Ganancias y Pacientes</CardTitle>
        <CardDescription className="hidden md:block">
          Analíticas comparativas del periodo seleccionado
        </CardDescription>
        <CardDescription className="md:hidden">
          Analíticas por periodo
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={(value) => value && setTimeRange(value)}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex"
          >
            <ToggleGroupItem value="30d">30 días</ToggleGroupItem>
            <ToggleGroupItem value="90d">3 meses</ToggleGroupItem>
            <ToggleGroupItem value="365d">1 año</ToggleGroupItem>
          </ToggleGroup>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Select a value"
            >
              <SelectValue placeholder="Periodo" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="30d" className="rounded-lg">
                30 días
              </SelectItem>
              <SelectItem value="90d" className="rounded-lg">
                3 meses
              </SelectItem>
              <SelectItem value="365d" className="rounded-lg">
                1 año
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-[500px] h-full w-full"
        >
          <BarChart accessibilityLayer data={chartDataProcessed}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tickFormatter={(value) => {
                if (timeRange === "365d") {
                  return formatChartMonth(value);
                } else if (timeRange === "90d") {
                  return formatChartQuincena(value);
                }
                // For 30d (weekly) or default
                return formatChartWeek(value);
              }}
            />
            <YAxis
              yAxisId="left"
              orientation="left"
              stroke="var(--color-ganancias)"
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `$${value}`}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              stroke="var(--color-pacientes)"
              tickLine={false}
              axisLine={false}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dashed" />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar
              yAxisId="left"
              dataKey="ganancias"
              fill="var(--color-ganancias)"
              radius={4}
            />
            <Bar
              yAxisId="right"
              dataKey="pacientes"
              fill="var(--color-pacientes)"
              radius={4}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
