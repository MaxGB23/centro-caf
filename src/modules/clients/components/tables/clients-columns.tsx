import { IconCircleCheckFilled, IconClockHour4Filled, IconXboxXFilled } from "@tabler/icons-react";
import type { ColumnDef } from "@tanstack/react-table";
import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { Badge } from "@/core/ui/badge";
import { Checkbox } from "@/core/ui/checkbox";
import { DragHandle } from "@/shared/components/data-table/components/drag-handle";
import { packageNames } from "@/shared/constants/packages";
import type { Client } from "../../schemas";
import { ClientActions } from "./client-actions";
import { cn } from "@/core/utils";
import { OctagonX } from "lucide-react";
import { formatCurrencyCompact } from "@/shared/utils/format";


export const columns: ColumnDef<Client>[] = [
  {
    id: "drag",
    header: () => null,
    cell: ({ row }) => <DragHandle id={row.original.id} />,
  },
  {
    id: "select",
    header: ({ table }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "nombre",
    accessorKey: "name",
    header: "Nombre",
    cell: ({ row }) => (
      <Link
        href={`/dashboard/cliente/${row.original.id}`}
        prefetch={false}
        className="text-primary font-medium hover:text-blue-600 dark:hover:text-blue-300"
      >
        {row.original.name}
      </Link>
    ),
    enableHiding: false,
  },
  {
    id: "edad",
    accessorKey: "age",
    header: "Edad",
    cell: ({ row }) => <div className="text-sm pl-1">{row.original.age}</div>,
  },
  {
    id: "patología",
    accessorKey: "pathology",
    header: "Patología",
    cell: ({ row }) => (
      <div className="text-sm whitespace-normal wrap-break-word">
        {row.original.pathology}
      </div>
    ),
  },
  {
    id: "paquete",
    accessorKey: "activePackage",
    header: "Paquete",
    cell: ({ row }) => (
      <div className={cn("text-sm", {
        "text-muted-foreground": !row.original.activePackage,
      })}>
        {row.original.activePackage
          ? packageNames[row.original.activePackage]
          : "Sin paquete"}
      </div>
    ),
  },
  {
    id: "sesiones",
    accessorKey: "sessionsDisplay",
    header: "Sesiones",
    meta: {
      className: "text-center",
    },
    cell: ({ row }) => (
      <div className={cn("text-sm pl-1.5", {
        "text-muted-foreground": !row.original.activePackage,
      })}>
        {row.original.activePackage
          ? row.original.sessionsDisplay
          : "N/A"}
      </div>
    ),
  },

  {
    id: "estatusCliente",
    accessorKey: "clientStatus",
    header: "Estatus Cliente",
    meta: {
      className: "text-center pr-0",
    },
    enableColumnFilter: true,
    filterFn: (row, columnId, filterValue) => {
      if (!filterValue) return true;
      return String(row.getValue(columnId)) === String(filterValue);
    },
    cell: ({ row }) => {
      const status = row.original.clientStatus;
      if (status === "Activo") {
        return (
          <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
            <IconCircleCheckFilled className="text-green-500 dark:text-emerald-400" />
            Activo
          </Badge>
        );
      }
      if (status === "Inactivo") {
        return (
          <Badge
            variant="outline"
            className="gap-1.5 p-4 py-2 text-sm text-foreground bg-neutral-50/50 dark:bg-neutral-900/50 dark:text-white"
          >
            < IconXboxXFilled className="text-destructive dark:text-pink-400" />
            Inactivo
          </Badge>
        );
      }
      return null;
    },
  },
  {
    id: "estatusPaquete",
    accessorKey: "packageStatus",
    header: "Estatus Paquete",
    meta: {
      className: "text-center pr-0",
    },
    cell: ({ row }) => {
      const { packageStatus, totalDebt } = row.original;
      const isActive = packageStatus === "Activo";
      const hasDebt = totalDebt > 0;
      const Icon = isActive ? IconCircleCheckFilled : IconClockHour4Filled;

      return (
        <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm ">
          <Icon
            className={cn({
              "text-blue-500 dark:text-cyan-400 ": isActive && !hasDebt,
              "text-destructive dark:text-pink-500 ": isActive && hasDebt,

            })}
          />
          {!isActive
            ? "No contratado"
            : !hasDebt
              ? "Activo/Pagado"
              : "Activo/Adeudo"}
        </Badge>
      );
    },
  },

  {
    id: "adeudo",
    accessorKey: "totalDebt",
    header: "Adeudo",
    cell: ({ row }) => {
      const { totalDebt, activePackage } = row.original;
      const isPaid = totalDebt === 0;
      const hasActivePackage = !!activePackage;

      return (
        <div
          className={cn("font-semibold", {
            // Estado crítico: Debe dinero (Rojo y más grande)
            "text-lg text-red-500 dark:text-destructive": totalDebt > 0,

            // Estado positivo: Saldo a favor (Azul)
            "text-blue-500 dark:text-blue-300 text-lg": totalDebt < 0,

            // Estado neutral: Sin deuda y sin paquete activo (Muted)
            "font-normal text-muted-foreground": isPaid && !hasActivePackage,

            // Estado neutral: Pagado con paquete activo
            "text-blue-500 dark:text-blue-300 text-base": isPaid && hasActivePackage,
          })}
        >
          {totalDebt !== 0
            ? formatCurrencyCompact(totalDebt)
            : !hasActivePackage
              ? "Al corriente"
              : "Pagado"}
        </div>
      );
    },
  },
  {
    id: "cita",
    accessorKey: "nextSession",
    header: "Próxima Cita",
    cell: ({ row }) => {
      const date = row.original.nextSession;

      if (!date)
        return (
          <div className="text-sm text-muted-foreground">No programada</div>
        );

      const sessionDate = new Date(date);
      const isOverdue = sessionDate < new Date();
      return (
        <div className="text-sm">
          <div suppressHydrationWarning>
            {format(sessionDate, "dd 'de' MMMM", { locale: es })}
          </div>
          <span
            suppressHydrationWarning
            className={cn("text-xs font-medium",
              isOverdue ? "text-destructive/90 dark:text-destructive dark:brightness-110" : "text-blue-500 dark:text-blue-300"
            )}
          >
            {isOverdue ? "Atrasada " : "Cita en "}
            {formatDistanceToNow(sessionDate, {
              addSuffix: false,
              locale: es,
            }).replace("alrededor de ", "")}
          </span>
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <ClientActions id={row.original.id} />,
  },
];
