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
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6">
      <div className="flex flex-col gap-2 px-6">
        <h1 className="text-3xl font-bold tracking-tight">
          Listado de Paquetes Actuales
        </h1>
        <p className="text-muted-foreground">
          Define los tipos de paquetes disponibles
        </p>
      </div>

      <div className="px-6">
        <Suspense fallback={<Skeleton className="h-[400px] w-full" />}>
          <PackageDefsTable data={definitions} />
        </Suspense>
      </div>
    </div>
  );
}
