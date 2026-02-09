"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { MoreHorizontal, Pencil, Power, PowerOff } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";
import { togglePackageStatus } from "../../actions/toggle-package-status";
import type { PackageDef } from "../../schemas";

interface PackageDefActionsProps {
  pkg: PackageDef;
}

export function PackageDefActions({ pkg }: PackageDefActionsProps) {
  const [isPending, startTransition] = useTransition();

  const handleToggleStatus = () => {
    startTransition(async () => {
      const result = await togglePackageStatus({ id: pkg.id });

      if (result.success) {
        toast.success(
          `Paquete ${pkg.status === "Activo" ? "desactivado" : "activado"} correctamente`
        );
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Abrir menú</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
          <DropdownMenuItem
            onClick={() => {
              // TODO: Open edit dialog
              toast.info("Próximamente: Editar paquete");
            }}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleToggleStatus}
            disabled={isPending}
            className={pkg.status === "Activo" ? "text-destructive" : "text-green-600"}
          >
            {pkg.status === "Activo" ? (
              <>
                <PowerOff className="mr-2 h-4 w-4" />
                Desactivar
              </>
            ) : (
              <>
                <Power className="mr-2 h-4 w-4" />
                Activar
              </>
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
