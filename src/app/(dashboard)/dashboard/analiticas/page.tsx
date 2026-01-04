import { getAnalyticsBaseStats } from "@/modules/clients/queries/get-analytics-data";
import { getChartDataAction } from "@/modules/clients/actions/get-chart-data-action";
import { AnalyticsView } from "@/modules/clients/components/analytics-view";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/core/auth/auth"

export default async function AnalyticsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    redirect("/login")
  }

  // Parallel fetching of initial stats and default chart data (30d)
  const [stats, initialChartData] = await Promise.all([
    getAnalyticsBaseStats(),
    getChartDataAction(30)
  ]);

  return <AnalyticsView initialStats={stats} initialChartData={initialChartData} />;
}
