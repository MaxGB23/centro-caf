"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Trash2, Plus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/core/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/core/ui/dialog"

import { ClientInfo } from "@/modules/clients/components/client-info"
import { ClientSummary } from "@/modules/clients/components/client-summary"
import { PackagesList } from "@/modules/packages/components/packages-list"
import { CreatePackageDialog } from "@/modules/packages/components/create-package-dialog"
import { ClientHistory } from "@/modules/clients/components/client-history"

import { deleteClient } from "@/modules/clients/actions/delete-client"
import { Badge } from "@/core/ui/badge"
import { formatCurrency } from "@/shared/utils/format"
import Link from "next/link"

interface ClientDetailViewProps {
  client: any
  packages: any[]
  payments: any[]
  sessions: any[]
}

const packageNames: Record<string, string> = {
  "S1": "1 Sesión",
  "S5": "5 Sesiones",
  "S10": "10 Sesiones",
  "S15": "15 Sesiones",
  "S20": "20 Sesiones",
};

export function ClientDetailView({ client, packages, payments, sessions }: ClientDetailViewProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("info")
  const [openDeleteClient, setOpenDeleteClient] = useState(false)
  const [isDeletingClient, setIsDeletingClient] = useState(false)
  const [openAddPackage, setOpenAddPackage] = useState(false)

  async function onDeleteClient() {
    setIsDeletingClient(true)
    const res = await deleteClient(client.id)

    if (res.error) {
      toast.error(res.error)
      setIsDeletingClient(false)
    } else {
      toast.success("Cliente eliminado correctamente")
      router.push("/dashboard")
    }
  }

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
            <TabsList className="p-2 h-12 w-full md:max-w-md">
              <TabsTrigger value="info" className="p-4">Información</TabsTrigger>
              <TabsTrigger value="packages" className="p-4">Paquetes</TabsTrigger>
              <TabsTrigger value="history" className="p-4">Historial</TabsTrigger>
            </TabsList>

            {/* TAB 1: Información */}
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

            {/* TAB 2: Paquetes */}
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

              <PackagesList
                clientId={client.id}
                packages={packages}
              />

              <CreatePackageDialog
                clientId={client.id}
                open={openAddPackage}
                onOpenChange={setOpenAddPackage}
              />
            </TabsContent>

            {/* TAB 3: Historial */}
            <TabsContent value="history" className="space-y-6">
              <ClientHistory
                clientId={client.id}
                packages={packages}
                payments={payments}
                sessions={sessions}
              />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}
