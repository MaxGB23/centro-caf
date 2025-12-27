import { notFound, redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/core/auth/auth"
import { ClientDetailView } from "@/modules/clients/components/client-detail-view"
import { getClientInfoData } from "@/modules/clients/queries/get-client-info-data"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    redirect("/login")
  }

  const { id } = await params

  // Only fetch data visible in the initial "info" tab
  // Other tabs will handle their own fetching via Server Components
  const client = await getClientInfoData(id)

  if (!client) {
    notFound()
  }

  return (
    <ClientDetailView
      client={client}
    />
  )
}
