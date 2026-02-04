"use client";

import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";

import { columns } from "./packages-columns";
import type { PackageRow } from "./types";

interface PackagesListProps {
  packages: PackageRow[];
}

export function PackagesList({ packages }: PackagesListProps) {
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
