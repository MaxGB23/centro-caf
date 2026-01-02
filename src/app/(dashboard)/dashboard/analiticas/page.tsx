import { getAnalyticsData } from "@/modules/clients/queries/get-analytics-data";
import { getAnalyticsChartData } from "@/modules/clients/queries/get-analytics-chart-data";
import { AnalyticsView } from "@/modules/clients/components/analytics-view";

export default async function AnalyticsPage() {
  const [stats, chartData] = await Promise.all([
    getAnalyticsData(),
    getAnalyticsChartData()
  ]);

  return <AnalyticsView stats={stats} chartData={chartData} />;
}
