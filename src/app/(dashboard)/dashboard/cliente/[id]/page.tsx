import { notFound, redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/core/auth/auth"
import { ClientDetailView } from "@/modules/clients/components/client-detail-view"
import { getClientInfoData } from "@/modules/clients/queries/get-client-info-data"
import { getClientPayments } from "@/modules/payments/queries/get-client-payments"
import { getClientSessions } from "@/modules/sessions/queries/get-client-sessions"
import { getClientPackages } from "@/modules/packages/queries/get-client-packages"

import { validateClientDetailParams } from "@/shared/lib/searchparams";

export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>,
  searchParams: Promise<{ tab?: string }>
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    redirect("/login")
  }

  const { id } = await params
  // 🎯 Strict Zod validation of URL params
  // Prevents invalid tab values from triggering unnecessary fetches
  const { tab } = validateClientDetailParams(await searchParams);

  // Fetch client base data (always needed for the header)
  const client = await getClientInfoData(id)

  if (!client) {
    notFound()
  }

  // Fetch tab-specific data on the server
  // This is still "lazy" because we only fetch what's needed for the active tab
  let packages = null
  let historyData = null

  if (tab === "packages") {
    packages = await getClientPackages(id)
  } else if (tab === "history") {
    const [historyPackages, payments, sessions] = await Promise.all([
      getClientPackages(id),
      getClientPayments(id),
      getClientSessions(id)
    ])
    historyData = { packages: historyPackages, payments, sessions }
  }

  return (
    <ClientDetailView
      client={client}
      initialTab={tab}
      initialPackages={packages}
      initialHistory={historyData}
    />
  )
}
