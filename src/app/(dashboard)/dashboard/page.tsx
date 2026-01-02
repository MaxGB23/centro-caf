import { DataTable } from "@/shared/components/data-table"
import { SectionCards } from "@/modules/clients/components/section-cards"
import { auth } from "@/core/auth/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDashboardClientsBase } from "@/modules/clients/queries/get-dashboard-clients-base";
import { getDashboardStats } from "@/modules/clients/queries/get-dashboard-data";

import { validateDashboardParams } from "@/shared/lib/searchparams";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // 🎯 Strict Zod validation of URL params
  // Prevents invalid params from reaching DB queries (free-tier optimized)
  const params = await searchParams;
  const { page, pageSize, search, status } = validateDashboardParams(params);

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
  console.log("Fecha y hora actual", new Date().toLocaleString());
  console.log("Fecha y hora actual del paas", Date.now());
  // console.log('DASHBOARD PAGE RENDER', Date.now())
  // console.log("clientsData", clientsData);
  // console.log("stats render", stats);

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          <SectionCards stats={stats} />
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