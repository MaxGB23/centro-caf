import { notFound, redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/core/auth/auth"
import { ClientDetailView } from "@/modules/clients/components/client-detail-view"
import { getClientDetail } from "@/modules/clients/queries/get-client-detail"
import { getClientPackages } from "@/modules/packages/queries/get-client-packages"
import { getClientPayments } from "@/modules/payments/queries/get-client-payments"
import { getClientSessions } from "@/modules/sessions/queries/get-client-sessions"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    redirect("/login")
  }

  const { id } = await params

  const [client, packages, payments, sessions] = await Promise.all([
    getClientDetail(id),
    getClientPackages(id),
    getClientPayments(id),
    getClientSessions(id),
  ])

  if (!client) {
    notFound()
  }

  return (
    <ClientDetailView
      client={client}
      packages={packages}
      payments={payments}
      sessions={sessions}
    />
  )
}
