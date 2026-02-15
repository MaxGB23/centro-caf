"use client";

import { useEffect, useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select";
import {
  getFullClientPaymentsAction,
  getFullClientSessionsAction,
} from "@/modules/clients/queries/details/get-full-history";
import { PaymentsList } from "@/modules/payments/components/tables/payments-table";
import { SessionsList } from "@/modules/sessions/components/tables/sessions-table";
import { PaymentRow } from "@/modules/payments/components/tables/types";
import { SessionRow } from "@/modules/sessions/components/tables/types";

import { formatPackageDate } from "@/shared/utils/format";
import { HistorySummary } from "./history-summary";
import type { PackageDefinitionPrisma } from "@/modules/package-definitions/schemas";

interface ClientHistoryProps {
  clientId: string;
  packages: {
    id: string;
    type: string;
    startDate: Date;
  }[];
  payments: PaymentRow[];
  sessions: SessionRow[];
  hasMorePayments: boolean;
  hasMoreSessions: boolean;
  totals?: {
    totalEarnings: number;
    totalSessions: number;
    totalPackages: number;
  };
  packageDefinitions?: PackageDefinitionPrisma[];
}

export function ClientHistory({
  clientId,
  packages,
  payments: initialPayments,
  sessions: initialSessions,
  hasMorePayments: initialHasMorePayments,
  hasMoreSessions: initialHasMoreSessions,
  totals,
  packageDefinitions,
}: ClientHistoryProps) {
  // Helper to get package name
  const getPackageName = (type: string) => {
    if (!packageDefinitions) return type;
    const def = packageDefinitions.find((d) => d.id === type);
    return def ? def.name : type;
  };
  const [historyFilterId, setHistoryFilterId] = useState<string>("all");

  // State for data management
  const [payments, setPayments] = useState(initialPayments);
  const [sessions, setSessions] = useState(initialSessions);

  // State for expanded view
  const [isPaymentsExpanded, setIsPaymentsExpanded] = useState(false);
  const [isSessionsExpanded, setIsSessionsExpanded] = useState(false);
  const [isPaymentsLoading, setIsPaymentsLoading] = useState(false);
  const [isSessionsLoading, setIsSessionsLoading] = useState(false);

  // Sync with props when they change (e.g. after revalidatePath)
  useEffect(() => {
    if (isPaymentsExpanded) {
      loadFullPayments();
    } else {
      setPayments(initialPayments);
    }
  }, [initialPayments]);

  useEffect(() => {
    if (isSessionsExpanded) {
      loadFullSessions();
    } else {
      setSessions(initialSessions);
    }
  }, [initialSessions]);

  const loadFullPayments = async () => {
    setIsPaymentsLoading(true);
    try {
      const fullPayments = await getFullClientPaymentsAction(clientId);
      setPayments(fullPayments);
      setIsPaymentsExpanded(true);
    } catch (error) {
      console.error("Failed to load full payments", error);
    } finally {
      setIsPaymentsLoading(false);
    }
  };

  const loadFullSessions = async () => {
    setIsSessionsLoading(true);
    try {
      const fullSessions = await getFullClientSessionsAction(clientId);
      setSessions(fullSessions);
      setIsSessionsExpanded(true);
    } catch (error) {
      console.error("Failed to load full sessions", error);
    } finally {
      setIsSessionsLoading(false);
    }
  };

  const filteredPayments =
    historyFilterId === "all"
      ? payments
      : payments.filter((p: any) => p.packageId === historyFilterId);

  const filteredSessions =
    historyFilterId === "all"
      ? sessions
      : sessions.filter((s: any) => s.packageId === historyFilterId);

  const showLoadMorePayments = !isPaymentsExpanded && initialHasMorePayments;
  const showLoadMoreSessions = !isSessionsExpanded && initialHasMoreSessions;

  return (
    <div className="space-y-6">
      <div className="flex md:flex-row flex-col gap-6 md:justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-2">
            Historial del cliente
          </h2>
          <p className="text-muted-foreground">
            Registro completo de pagos y sesiones
          </p>
        </div>
        <div className="flex gap-4 items-center">
          <div>
            <Select value={historyFilterId} onValueChange={setHistoryFilterId}>
              <SelectTrigger className="w-[280px] hover:bg-gray-50 dark:bg-neutral-800">
                <SelectValue placeholder="Filtrar por paquete" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los paquetes</SelectItem>
                {/* Arreglar el package name, evitar uso de codigo */}
                {packages.map((pkg) => (
                  <SelectItem key={pkg.id} value={pkg.id}>
                    {getPackageName(pkg.type)} -{" "}
                    {formatPackageDate(pkg.startDate)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <HistorySummary
        totalEarnings={
          totals?.totalEarnings ??
          payments.reduce((sum: number, p: any) => sum + p.amount, 0)
        }
        totalSessions={totals?.totalSessions ?? sessions.length}
        totalPackages={totals?.totalPackages ?? packages.length}
      />

      <PaymentsList
        clientId={clientId}
        payments={filteredPayments}
        onShowAll={loadFullPayments}
        isLoadingMore={isPaymentsLoading}
        showLoadMore={showLoadMorePayments}
      />

      <SessionsList
        sessions={filteredSessions}
        onShowAll={loadFullSessions}
        isLoadingMore={isSessionsLoading}
        showLoadMore={showLoadMoreSessions}
      />
    </div>
  );
}
