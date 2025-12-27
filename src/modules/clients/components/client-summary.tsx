"use client"

import { useState } from "react"
import { DollarSign, CalendarCheck, Plus } from "lucide-react"

import { Button } from "@/core/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/card"
import { Label } from "@/core/ui/label"

import { CreatePackageDialog } from "@/modules/packages/components/create-package-dialog"
import { packageNames } from "@/shared/constants/packages"
import { formatCurrency } from "@/shared/utils/format"

interface ClientSummaryProps {
  client: {
    id: string
    activePackage: {
      id: string
      type: string
      sessionsRemaining: number
      sessionsTotal: number
      currentDebt: number
    } | null
  }
}

export function ClientSummary({ client }: ClientSummaryProps) {
  const [openAddPackage, setOpenAddPackage] = useState(false)

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Resumen</CardTitle>
          <CardDescription>Estado actual del cliente</CardDescription>
        </CardHeader>
        <CardContent className="space-y-7">
          {client.activePackage ? (
            <>
              <div>
                <Label className="text-muted-foreground text-sm">Paquete actual</Label>
                <p className="font-semibold text-lg mt-1">
                  {packageNames[client.activePackage.type] || client.activePackage.type}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground text-sm">Sesiones restantes</Label>
                {client.activePackage.sessionsRemaining === 0 ? (
                  <p className="font-semibold text-lg mt-1">Completadas</p>
                ) : (
                  <p className="font-semibold text-lg mt-1">{client.activePackage.sessionsRemaining}</p>
                )}
              </div>
              <div>
                <Label className="text-muted-foreground text-sm">Adeudo actual</Label>
                <p className={`font-semibold text-lg mt-1 ${client.activePackage.currentDebt > 0 ? "text-destructive" : "text-green-600"}`}>
                  {formatCurrency(client.activePackage.currentDebt)}
                </p>
              </div>
            </>
          ) : (
            <div className="text-muted-foreground">No hay paquete activo</div>
          )}

          <Button className="w-full" onClick={() => setOpenAddPackage(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Agregar paquete
          </Button>
        </CardContent>
      </Card>

      <CreatePackageDialog
        clientId={client.id}
        open={openAddPackage}
        onOpenChange={setOpenAddPackage}
      />
    </div>
  )
}
