"use client"

import { useState } from "react"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/select"

import { HistorySummary } from "./history-summary"
import { PaymentsList } from "@/modules/payments/components/payments-list"
import { SessionsList } from "@/modules/sessions/components/sessions-list"
import { packageNames } from "@/shared/constants/packages"
import { formatPackageDate } from "@/shared/utils/format"

interface ClientHistoryProps {
  clientId: string
  packages: {
    id: string
    type: string
    startDate: Date
  }[]
  payments: any[]
  sessions: any[]
  hasMorePayments: boolean
  hasMoreSessions: boolean
}

export function ClientHistory({ clientId, packages, payments, sessions, hasMorePayments, hasMoreSessions }: ClientHistoryProps) {
  const [historyFilterId, setHistoryFilterId] = useState<string>("all")

  const filteredPayments = historyFilterId === "all"
    ? payments
    : payments.filter(p => p.packageId === historyFilterId)

  const filteredSessions = historyFilterId === "all"
    ? sessions
    : sessions.filter(s => s.packageId === historyFilterId)

  return (
    <div className="space-y-6">
      <div className="flex md:flex-row flex-col gap-6 md:justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-2">Historial del cliente</h2>
          <p className="text-muted-foreground">Registro completo de pagos y sesiones</p>
        </div>
        <div className="flex gap-4 items-center">
          <div>
            <Select value={historyFilterId} onValueChange={setHistoryFilterId}>
              <SelectTrigger className="w-[280px] hover:bg-gray-50 dark:bg-neutral-800">
                <SelectValue placeholder="Filtrar por paquete" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los paquetes</SelectItem>
                {packages.map(pkg => (
                  <SelectItem key={pkg.id} value={pkg.id}>
                    {packageNames[pkg.type] || pkg.type} - {formatPackageDate(pkg.startDate)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <HistorySummary
        totalEarnings={payments.reduce((sum, p) => sum + p.amount, 0)}
        totalSessions={sessions.length}
        totalPackages={packages.length}
      />

      <PaymentsList
        clientId={clientId}
        payments={filteredPayments}
        hasMore={hasMorePayments}
      />

      <SessionsList
        clientId={clientId}
        sessions={filteredSessions}
        hasMore={hasMoreSessions}
      />

    </div>
  )
}
