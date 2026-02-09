import { Suspense } from "react";

import { requireAdmin } from "@/core/auth/guards";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";
import { Skeleton } from "@/core/ui/skeleton";
import { PackageDefsTable } from "@/modules/package-definitions/components/tables/package-defs-table";

export const metadata = {
  title: "Administración de Paquetes",
};

export default async function PackageDefinitionsPage() {
  await requireAdmin();

  const definitions = await getCachedPackageDefinitions();

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Tipos de Paquetes</h1>
        <p className="text-muted-foreground">
          Gestiona los tipos de paquetes disponibles en el sistema.
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-[400px] w-full" />}>
        <PackageDefsTable data={definitions} />
      </Suspense>
    </div>
  );
}
