"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/core/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/core/ui/toggle-group"

// import { chartData } from "@/modules/clients/data/chart-data"

export const description = "A multiple bar chart with filters"

const chartConfig = {
  ganancias: {
    label: "Ganancias",
    color: "var(--chart-4)",
  },
  pacientes: {
    label: "Pacientes",
    color: "var(--chart-5)",
  },
} satisfies ChartConfig

interface ChartBarMultipleProps {
  className?: string
  chartData: {
    date: string;
    ganancias: number;
    pacientes: number;
  }[];
}

export function ChartBarMultiple({ className, chartData }: ChartBarMultipleProps) {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState("90d")

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("30d")
    }
  }, [isMobile])

  const chartDataProcessed = React.useMemo(() => {
    const data = chartData.filter((item) => {
      const date = new Date(item.date)
      const referenceDate = new Date()
      let daysToSubtract = 90
      if (timeRange === "30d") {
        daysToSubtract = 30
      } else if (timeRange === "90d") {
        daysToSubtract = 90
      } else if (timeRange === "365d") {
        daysToSubtract = 365
      }
      const startDate = new Date(referenceDate)
      startDate.setDate(startDate.getDate() - daysToSubtract)
      return date >= startDate
    })

    if (timeRange === "365d") {
      const monthlyData: Record<string, { ganancias: number; pacientes: number; date: string }> = {}
      data.forEach((item) => {
        // Parse "YYYY-MM-DD" directly to avoid UTC shifts
        const [yStr, mStr] = item.date.split("-")
        const key = `${yStr}-${mStr}` // YYYY-MM
        if (!monthlyData[key]) {
          monthlyData[key] = { ganancias: 0, pacientes: 0, date: `${key}-01` }
        }
        monthlyData[key].ganancias += item.ganancias
        monthlyData[key].pacientes += item.pacientes
      })
      return Object.values(monthlyData).sort((a, b) => a.date.localeCompare(b.date))
    } else if (timeRange === "90d") {
      // Aggregate by fortnight (quincenas)
      const fortnightlyData: Record<string, { ganancias: number; pacientes: number; date: string }> = {}
      data.forEach(item => {
        // Parse date string manually
        const [yStr, mStr, dStr] = item.date.split("-")
        const day = parseInt(dStr, 10)

        const fortnightType = day <= 15 ? '01' : '16'
        const key = `${yStr}-${mStr}-${fortnightType}`

        if (!fortnightlyData[key]) {
          fortnightlyData[key] = { ganancias: 0, pacientes: 0, date: key }
        }
        fortnightlyData[key].ganancias += item.ganancias
        fortnightlyData[key].pacientes += item.pacientes
      })
      return Object.values(fortnightlyData).sort((a, b) => a.date.localeCompare(b.date))
    } else if (timeRange === "30d") {
      // Aggregate by week
      const weeklyData: Record<string, { ganancias: number; pacientes: number; date: string }> = {}
      data.forEach(item => {
        const [yStr, mStr, dStr] = item.date.split("-")
        const y = parseInt(yStr, 10)
        const m = parseInt(mStr, 10) - 1 // 0-indexed
        const d = parseInt(dStr, 10)

        // Use local time construction
        const date = new Date(y, m, d)

        const day = date.getDay()
        const diff = date.getDate() - day + (day === 0 ? -6 : 1) // adjust when day is sunday (make Monday start)

        const monday = new Date(date)
        monday.setDate(diff)

        // Format manually to YYYY-MM-DD
        const monY = monday.getFullYear()
        const monM = String(monday.getMonth() + 1).padStart(2, "0")
        const monD = String(monday.getDate()).padStart(2, "0")

        const key = `${monY}-${monM}-${monD}`

        if (!weeklyData[key]) {
          weeklyData[key] = { ganancias: 0, pacientes: 0, date: key }
        }
        weeklyData[key].ganancias += item.ganancias
        weeklyData[key].pacientes += item.pacientes
      })
      return Object.values(weeklyData).sort((a, b) => a.date.localeCompare(b.date))
    }

    return data
  }, [timeRange])

  return (
    <Card className={`flex flex-col ${className}`}>
      <CardHeader>
        <CardTitle>Total de Ganancias y Pacientes</CardTitle>
        <CardDescription>
          Analíticas comparativas del periodo seleccionado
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
              <SelectItem value="365d" className="rounded-lg">
                1 año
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
                const date = new Date(value)
                if (timeRange === "365d") {
                  return date.toLocaleDateString("es-MX", { month: "short" })
                } else if (timeRange === "90d") {
                  const day = date.getDate()
                  const month = date.toLocaleDateString("es-MX", { month: "short" })
                  return day <= 15 ? `1ª Q. ${month}` : `2ª Q. ${month}`
                }
                // For 30d (weekly) or default
                return date.toLocaleDateString("es-MX", {
                  month: "short",
                  day: "numeric",
                })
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
            <Bar yAxisId="left" dataKey="ganancias" fill="var(--color-ganancias)" radius={4} />
            <Bar yAxisId="right" dataKey="pacientes" fill="var(--color-pacientes)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
