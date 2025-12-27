"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Plus } from "lucide-react"

import { Button } from "@/core/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/tabs"

import { ClientInfo } from "@/modules/clients/components/client-info"
import { ClientSummary } from "@/modules/clients/components/client-summary"
import { PackagesList } from "@/modules/packages/components/packages-list"
import { CreatePackageDialog } from "@/modules/packages/components/create-package-dialog"
import { ClientHistory } from "@/modules/clients/components/client-history"

import { Badge } from "@/core/ui/badge"
import { formatCurrency } from "@/shared/utils/format"
import Link from "next/link"
import { Skeleton } from "@/core/ui/skeleton"

interface ClientDetailViewProps {
  client: {
    id: string
    name: string
    age: number
    email: string | null
    phone: string | null
    patologia: string
    notes: string | null
    status: string
    totalDebt: number
    activePackage: {
      id: string
      type: string
      sessionsRemaining: number
      sessionsTotal: number
      currentDebt: number
    } | null
  }
}

const packageNames: Record<string, string> = {
  "S1": "1 Sesión",
  "S5": "5 Sesiones",
  "S10": "10 Sesiones",
  "S15": "15 Sesiones",
  "S20": "20 Sesiones",
};

/**
 * Client Detail View - Respects fetching boundaries
 * 
 * - Tab "info": Data already loaded (client + activePackage)
 * - Tab "packages": Lazy loaded when tab is activated (client-side fetch)
 * - Tab "history": Lazy loaded when tab is activated (client-side fetch)
 */
export function ClientDetailView({ client }: ClientDetailViewProps) {
  const [activeTab, setActiveTab] = useState("info")
  const [openAddPackage, setOpenAddPackage] = useState(false)

  // Lazy loading state for packages tab
  const [packages, setPackages] = useState<any[] | null>(null)
  const [loadingPackages, setLoadingPackages] = useState(false)

  // Lazy loading state for history tab
  const [historyData, setHistoryData] = useState<{
    packages: any[]
    payments: any[]
    sessions: any[]
  } | null>(null)
  const [loadingHistory, setLoadingHistory] = useState(false)

  // Fetch packages when tab is activated
  useEffect(() => {
    if (activeTab === "packages" && packages === null && !loadingPackages) {
      setLoadingPackages(true)
      fetch(`/api/clients/${client.id}/packages`)
        .then(res => res.json())
        .then(data => {
          setPackages(data)
          setLoadingPackages(false)
        })
        .catch(err => {
          console.error("Error loading packages:", err)
          setLoadingPackages(false)
        })
    }
  }, [activeTab, packages, loadingPackages, client.id])

  // Fetch history data when tab is activated
  useEffect(() => {
    if (activeTab === "history" && historyData === null && !loadingHistory) {
      setLoadingHistory(true)
      Promise.all([
        fetch(`/api/clients/${client.id}/packages`).then(res => res.json()),
        fetch(`/api/clients/${client.id}/payments`).then(res => res.json()),
        fetch(`/api/clients/${client.id}/sessions`).then(res => res.json()),
      ])
        .then(([packages, payments, sessions]) => {
          setHistoryData({ packages, payments, sessions })
          setLoadingHistory(false)
        })
        .catch(err => {
          console.error("Error loading history:", err)
          setLoadingHistory(false)
        })
    }
  }, [activeTab, historyData, loadingHistory, client.id])

  return (
    <div className="flex flex-col h-full">
      <main className="flex-1 overflow-auto p-6 ">

        <div className="px-2 space-y-6 xl:px-12">
          <div className="flex items-center">
            <Link href="/dashboard" className="flex items-center gap-2 text-sm text-muted-foreground font-semibold hover:text-blue-500 dark:hover:text-blue-300">
              <ArrowLeft className="size-3" />
              <span className="">Volver a clientes</span>
            </Link>
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{client.name}</h1>
              <p className="text-muted-foreground mt-1">{client.patologia}</p>
            </div>
            <div className="flex flex-wrap gap-4 md:flex-row md:gap-2 ">
              <Badge className="px-4 py-2" variant={client.status === "Activo" ? "default" : "secondary"}>Paciente {client.status}</Badge>
              {client.totalDebt > 0 && (
                <Badge className="px-4 py-2" variant="destructive">Adeudo: {formatCurrency(client.totalDebt)}</Badge>
              )}
              {client.activePackage && <Badge className="px-4 py-2" variant="default">Paquete de {packageNames[client.activePackage.type] || client.activePackage.type}</Badge>}
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="h-10 w-full md:max-w-md">
              <TabsTrigger value="info">Información</TabsTrigger>
              <TabsTrigger value="packages">Paquetes</TabsTrigger>
              <TabsTrigger value="history">Historial</TabsTrigger>
            </TabsList>

            {/* TAB 1: Información - Data already loaded */}
            <TabsContent value="info" className="space-y-6">
              <div className="grid gap-6 md:grid-cols-3">
                <div className="md:col-span-2">
                  <ClientInfo client={client} />
                </div>
                <div className="space-y-6">
                  <ClientSummary client={client} />
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: Paquetes - Lazy loaded */}
            <TabsContent value="packages" className="space-y-6">
              <div className="flex gap-6 md:flex-row flex-col justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight mb-2">Paquetes del cliente</h2>
                  <p className="text-muted-foreground">Gestiona los paquetes de sesiones</p>
                </div>
                <Button onClick={() => setOpenAddPackage(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar paquete
                </Button>
              </div>

              {loadingPackages ? (
                <PackagesSkeleton />
              ) : packages ? (
                <PackagesList clientId={client.id} packages={packages} />
              ) : null}

              <CreatePackageDialog
                clientId={client.id}
                open={openAddPackage}
                onOpenChange={setOpenAddPackage}
              />
            </TabsContent>

            {/* TAB 3: Historial - Lazy loaded */}
            <TabsContent value="history" className="space-y-6">
              {loadingHistory ? (
                <HistorySkeleton />
              ) : historyData ? (
                <ClientHistory
                  clientId={client.id}
                  packages={historyData.packages}
                  payments={historyData.payments}
                  sessions={historyData.sessions}
                />
              ) : null}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}

// Skeleton components
function PackagesSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}
