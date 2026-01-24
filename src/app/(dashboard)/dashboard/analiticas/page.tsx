import { AnalyticsView } from "@/modules/clients/components/analytics/analytics-view";
import {
  getAnalyticsBaseStats,
  getChartDataAction,
} from "@/modules/clients/queries";

export default async function AnalyticsPage() {
  // Parallel fetching of initial stats and default chart data (30d)
  const [stats, initialChartData] = await Promise.all([
    getAnalyticsBaseStats(),
    getChartDataAction(30),
  ]);

  return (
    <AnalyticsView initialStats={stats} initialChartData={initialChartData} />
  );
}
