"use client";

import { ArrowLeft, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQueryStates } from "nuqs";
import { useState } from "react";
import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import { Skeleton } from "@/core/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/tabs";
import { CreatePackageDialog } from "@/modules/packages/components/create-package-dialog";
import { PackagesList } from "@/modules/packages/components/tables/packages-table";
import { clientDetailSearchParams } from "@/shared/lib/searchparams";
import { formatCurrency } from "@/shared/utils/format";
import type { PackageDefinitionPrisma } from "@/modules/package-definitions/schemas";
import { ClientHistory } from "./client-history";
import { ClientInfo } from "./client-info";
import { ClientSummary } from "./client-summary";

export type ClientStatus = "Activo" | "Inactivo";

interface ClientDetailViewProps {
  client: {
    id: string;
    name: string;
    age: number;
    email: string | null;
    phone: string | null;
    pathology: string;
    notes: string | null;
    status: ClientStatus;
    totalDebt: number;
    activePackage: {
      id: string;
      type: string;
      sessionsRemaining: number;
      sessionsTotal: number;
      currentDebt: number;
      nextSessionDate: Date | null;
      // ✅ New fields matching getClientInfoData return type
      completedSessions: number;
      availableSlots: number;
    } | null;
  };

  initialPackages?: any[] | null;
  initialHistory?: {
    packages: any[];
    payments: any[];
    sessions: any[];
    hasMorePayments: boolean;
    hasMoreSessions: boolean;
    totals?: {
      totalEarnings: number;
      totalSessions: number;
      totalPackages: number;
    };
  } | null;

  packageDefinitions: PackageDefinitionPrisma[];
}



/**
 * Client Detail View - Respects fetching boundaries via Server Components
 *
 * - Tab "info": Data loaded in page-level fetch
 * - Tab "packages": Data fetched on server when tab is active in URL
 * - Tab "history": Data fetched on server when tab is active in URL
 */
export function ClientDetailView({
  client,
  initialPackages,
  initialHistory,
  packageDefinitions,
}: ClientDetailViewProps) {
  // NUQS State - Using shared robust parsers for navigation
  const [{ tab: activeTab }, setQueryParams] = useQueryStates(
    clientDetailSearchParams,
    {
      shallow: false, // 🎯 Essential: triggers server re-render when tab changes
    },
  );

  const router = useRouter();
  const handleBack = () => {
    if (window.history.length > 2) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  };

  const setActiveTab = (newTab: string) =>
    setQueryParams({ tab: newTab as any });
  const [openAddPackage, setOpenAddPackage] = useState(false);

  // Helper to get package name from definitions or fallback to constants or ID
  const getPackageName = (type: string) => {
    const def = packageDefinitions.find(d => d.id === type);
    return def ? def.name : type;
  };

  return (
    <div className="flex flex-col">
      <div className="p-4 pt-4">
        <div className="px-2 space-y-3 lg:px-8">
          <div className="flex items-center">
            <Button
              variant="ghost"
              onClick={handleBack}
              className="flex items-center gap-2 text-sm text-muted-foreground font-semibold p-0! hover:bg-transparent! hover:text-blue-600 dark:hover:text-blue-300"
            >
              <ArrowLeft className="size-3" />
              <span>Volver a clientes</span>
            </Button>
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {client.name}
              </h1>
              <p className="text-muted-foreground mt-1 mb-2">
                {client.pathology}
              </p>
            </div>
            <div className="flex flex-wrap gap-4 md:flex-row md:gap-2 mb-4">
              <Badge
                className="px-4 py-2"
                variant={client.status === "Activo" ? "default" : "secondary"}
              >
                Paciente {client.status}
              </Badge>
              {client.totalDebt > 0 && (
                <Badge className="px-4 py-2" variant="destructive">
                  Adeudo total: {formatCurrency(client.totalDebt)}
                </Badge>
              )}
              {client.activePackage && (
                <Badge className="px-4 py-2" variant="default">
                  Paquete {" "}
                  {getPackageName(client.activePackage.type)}
                </Badge>
              )}
            </div>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="space-y-6"
          >
            <TabsList className="h-10 w-full md:max-w-md">
              <TabsTrigger value="info">Información</TabsTrigger>
              <TabsTrigger value="packages">Paquetes</TabsTrigger>
              <TabsTrigger value="history">Historial</TabsTrigger>
            </TabsList>

            {/* TAB 1: Información - Data already loaded */}
            <TabsContent value="info" className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-3 ">
                <div className="lg:col-span-2">
                  <ClientInfo client={client} />
                </div>
                <ClientSummary
                  client={client}
                  packageDefinitions={packageDefinitions}
                />
              </div>
            </TabsContent>

            {/* TAB 2: Paquetes - Server-side Lazy loaded */}
            <TabsContent value="packages" className="space-y-6">
              <div className="flex gap-6 md:flex-row flex-col justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight mb-2">
                    Paquetes del cliente
                  </h2>
                  <p className="text-muted-foreground">
                    Gestiona los paquetes de sesiones
                  </p>
                </div>
                <Button onClick={() => setOpenAddPackage(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar paquete
                </Button>
              </div>

              {initialPackages ? (
                <PackagesList
                  packages={initialPackages}
                  packageDefinitions={packageDefinitions}
                />
              ) : (
                <PackagesSkeleton />
              )}

              <CreatePackageDialog
                clientId={client.id}
                open={openAddPackage}
                onOpenChange={setOpenAddPackage}
                availablePackages={packageDefinitions}
              />
            </TabsContent>

            {/* TAB 3: Historial - Server-side Lazy loaded */}
            <TabsContent value="history" className="space-y-6">
              {initialHistory ? (
                <ClientHistory
                  clientId={client.id}
                  packages={initialHistory.packages}
                  payments={initialHistory.payments}
                  sessions={initialHistory.sessions}
                  hasMorePayments={initialHistory.hasMorePayments}
                  hasMoreSessions={initialHistory.hasMoreSessions}
                  totals={initialHistory.totals}
                  packageDefinitions={packageDefinitions}
                />
              ) : (
                <HistorySkeleton />
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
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
