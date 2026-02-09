"use client";

import { useMemo } from "react";
import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";
import type { PackageDefinition } from "@/core/db/generated/prisma/client";

import { getColumns } from "./packages-columns";
import type { PackageRow } from "./types";

interface PackagesListProps {
  packages: PackageRow[];
  packageDefinitions?: PackageDefinition[];
}

export function PackagesList({
  packages,
  packageDefinitions,
}: PackagesListProps) {
  const columns = useMemo(
    () => getColumns(packageDefinitions),
    [packageDefinitions]
  );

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
