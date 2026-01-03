import { getAnalyticsBaseStats } from "@/modules/clients/queries/get-analytics-data";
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

  const stats = await getAnalyticsBaseStats();

  return <AnalyticsView initialStats={stats} />;
}
