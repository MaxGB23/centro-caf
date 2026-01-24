"use client";

import * as React from "react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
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
import { formatChartDate, formatChartMonth } from "@/shared/utils/format";

// import { chartData } from "@/modules/clients/data/chart-data"

export const description = "An interactive area chart";

const CHART_COLORS = {
  desktop: "var(--chart-6)",
  mobile: "var(--chart-6)",
};

const chartConfig = {
  visitors: {
    label: "Visitantes",
  },
  ganancias: {
    label: "Ganancias",
    color: CHART_COLORS.desktop,
  },
  pacientes: {
    label: "Pacientes Activos",
    color: CHART_COLORS.mobile,
  },
} satisfies ChartConfig;

import { getChartDataAction } from "@/modules/clients/queries/analytics/get-chart-data";

// ...

export function ChartAreaInteractive() {
  const isMobile = useIsMobile();
  const [timeRange, setTimeRange] = React.useState("30d");
  const [data, setData] = React.useState<
    { date: string; ganancias: number; pacientes: number }[]
  >([]);

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("30d");
    }
  }, [isMobile]);

  React.useEffect(() => {
    const fetchData = async () => {
      let days = 30;
      if (timeRange === "90d") days = 90;
      if (timeRange === "365d") days = 365;

      try {
        const result = await getChartDataAction(days);
        setData(result);
      } catch (error) {
        console.error("Failed to fetch chart data", error);
      }
    };
    fetchData();
  }, [timeRange]);

  // filteredData is now just data
  const filteredData = data;

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Total de Ganancias</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Ganancias por periodo
          </span>
          <span className="@[540px]/card:hidden">Periodo seleccionado</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={setTimeRange}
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
              <SelectItem value="365d" className="rounded-lg">
                Año
              </SelectItem>
              <SelectItem value="90d" className="rounded-lg">
                3 meses
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                30 días
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full"
        >
          <AreaChart data={filteredData}>
            <defs>
              <linearGradient id="fillGanancias" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-ganancias)"
                  stopOpacity={1.0}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-ganancias)"
                  stopOpacity={0.1}
                />
              </linearGradient>
              <linearGradient id="fillPacientes" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-pacientes)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-pacientes)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value) => {
                if (timeRange === "365d") {
                  return formatChartMonth(value);
                }
                return formatChartDate(value);
              }}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => formatChartDate(value)}
                  indicator="dot"
                />
              }
            />
            <Area
              dataKey="pacientes"
              type="natural"
              fill="url(#fillPacientes)"
              stroke="var(--color-pacientes)"
              stackId="a"
            />
            <Area
              dataKey="ganancias"
              type="natural"
              fill="url(#fillGanancias)"
              stroke="var(--color-ganancias)"
              stackId="a"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
