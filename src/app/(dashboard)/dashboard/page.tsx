import { ClientsTable } from "@/modules/clients/components/tables/clients-table"
import { SectionCards } from "@/modules/clients/components/dashboard/section-cards"
import { ErrorBoundaryTest } from "@/shared/components/dev/error-boundary-test";

import { getDashboardClientsBase } from "@/modules/clients/queries/get-dashboard-clients-base";
import { getDashboardStats } from "@/modules/clients/queries/get-dashboard-data";
import { validateDashboardParams } from "@/shared/lib/searchparams";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // 🎯 Strict Zod validation of URL params
  // Prevents invalid params from reaching DB queries (free-tier optimized)
  const params = await searchParams;
  const { page, pageSize, search, status } = validateDashboardParams(params);

  const [clientsData, stats] = await Promise.all([
    getDashboardClientsBase({ page, pageSize, search, status }),
    getDashboardStats(),
  ]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          {/* <MotivationalQuoteCard /> */}
          <SectionCards stats={stats} />
          <ClientsTable
            data={clientsData.data}
            pageCount={clientsData.pageCount}
            totalCount={clientsData.totalCount}
          />
        </div>
        {/* 🧪 COMPONENTE DE PRUEBA - ELIMINAR DESPUÉS DE PROBAR */}
        <ErrorBoundaryTest />
      </div>
    </div>
  )
}
