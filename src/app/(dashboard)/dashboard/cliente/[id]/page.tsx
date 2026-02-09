import { notFound } from "next/navigation";
import { ClientDetailView } from "@/modules/clients/components/details/client-detail-view";
import { getClientInfoData, getClientTotals } from "@/modules/clients/queries";
import { getClientPackages } from "@/modules/packages/queries/get-client-packages";
import { getClientPayments } from "@/modules/payments/queries/get-client-payments";
import { getClientSessions } from "@/modules/sessions/queries/get-client-sessions";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

import { validateClientDetailParams } from "@/shared/lib/searchparams";

export default async function ClientDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  // 🎯 Strict Zod validation of URL params
  // Prevents invalid tab values from triggering unnecessary fetches
  const { tab } = validateClientDetailParams(await searchParams);

  // Fetch client base data (always needed for the header) and package definitions
  const [client, packageDefinitions] = await Promise.all([
    getClientInfoData(id),
    getCachedPackageDefinitions(),
  ]);

  if (!client) {
    notFound();
  }

  // Fetch tab-specific data on the server
  // This is still "lazy" because we only fetch what's needed for the active tab
  let packages = null;
  let historyData = null;

  if (tab === "packages") {
    packages = await getClientPackages(id);
  } else if (tab === "history") {
    const [historyPackages, payments, sessions, totals] = await Promise.all([
      getClientPackages(id),
      getClientPayments(id, { limit: 6 }), // Fetch 6 to check for "more"
      getClientSessions(id, { limit: 6 }), // Fetch 6 to check for "more"
      getClientTotals(id),
    ]);

    const hasMorePayments = payments.length > 5;
    const hasMoreSessions = sessions.length > 5;

    historyData = {
      packages: historyPackages,
      payments: payments.slice(0, 5),
      sessions: sessions.slice(0, 5),
      hasMorePayments,
      hasMoreSessions,
      totals,
    };
  }

  return (
    <ClientDetailView
      client={client}
      initialPackages={packages}
      initialHistory={historyData}
      packageDefinitions={packageDefinitions}
    />
  );
}
