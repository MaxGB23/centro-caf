"use client";

import { Plus } from "lucide-react";
import { Button } from "@/core/ui/button";

interface PackageDefsTableToolbarProps {
  onOpenCreate: () => void;
}

export function PackageDefsTableToolbar({ onOpenCreate }: PackageDefsTableToolbarProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex flex-1 items-center space-x-2">
        {/* Simple table - no filters needed */}
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={onOpenCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Tipo de Paquete
        </Button>
      </div>
    </div>
  );
}
