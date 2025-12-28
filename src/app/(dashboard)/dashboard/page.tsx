import { DataTable } from "@/shared/components/data-table"
import { SectionCards } from "@/modules/clients/components/section-cards"
import { auth } from "@/core/auth/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDashboardClientsBase } from "@/modules/clients/queries/get-dashboard-clients-base";
import { getDashboardStats } from "@/modules/clients/queries/get-dashboard-data";

import { dashboardCache } from "@/shared/lib/searchparams";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // 🎯 Robust sanitization of URL params via NUQS cache
  const params = await searchParams;
  const { search: rawSearch, status, page: rawPage, pageSize: rawPageSize } = dashboardCache.parse(params);

  // Sanitize numeric inputs and strings to prevent invalid states
  const page = Math.max(1, rawPage);
  const pageSize = Math.max(1, rawPageSize);
  const search = rawSearch.trim();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const [clientsData, stats] = await Promise.all([
    getDashboardClientsBase({ page, pageSize, search, status }),
    getDashboardStats(),
  ]);
  // console.log('DASHBOARD PAGE RENDER', Date.now())
  // console.log("clientsData", clientsData);
  // console.log("stats", stats);

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <SectionCards stats={stats} />
          {/* <div className="px-4 lg:px-6">
                <ChartAreaInteractive />
              </div> */}
          <DataTable
            data={clientsData.data}
            pageCount={clientsData.pageCount}
            totalCount={clientsData.totalCount}
          />
        </div>
      </div>
    </div>

  )
}
