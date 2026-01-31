"use client";

import { useMemo } from "react";
import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";

import { getColumns, type Package } from "./tables/packages-columns";

interface PackagesListProps {
  clientId: string;
  packages: Package[];
}

export function PackagesList({ clientId, packages }: PackagesListProps) {
  const columns = useMemo(() => getColumns(clientId), [clientId]);

  return (
    <SimpleDataTable
      data={packages}
      columns={columns}
      showBorder={true}
      isHeaderMuted={true}
      emptyMessage="No hay paquetes registrados"
    />
  );
}
