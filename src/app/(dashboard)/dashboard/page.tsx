import { DataTable } from "@/shared/components/data-table"
import { SectionCards } from "@/modules/clients/components/section-cards"
import { auth } from "@/core/auth/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDashboardClientsBase } from "@/modules/clients/queries/get-dashboard-clients-base";
import { getDashboardStats } from "@/modules/clients/queries/get-dashboard-data";

export default async function Page() {

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const [data, stats] = await Promise.all([
    getDashboardClientsBase(),
    getDashboardStats(),
  ]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <SectionCards data={data} stats={stats} />
          {/* <div className="px-4 lg:px-6">
                <ChartAreaInteractive />
              </div> */}
          <DataTable data={data} />
        </div>
      </div>
    </div>

  )
}
