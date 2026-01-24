import { IconCircleCheckFilled, IconX } from "@tabler/icons-react";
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
    accessorKey: "nombre",
    header: "Nombre",
    cell: ({ row }) => (
      <Link
        href={`/dashboard/cliente/${row.original.id}`}
        prefetch={false}
        className="text-primary font-medium hover:text-blue-600 dark:hover:text-blue-300"
      >
        {row.original.nombre}
      </Link>
    ),
    enableHiding: false,
  },
  {
    accessorKey: "edad",
    header: "Edad",
    cell: ({ row }) => <div className="text-sm pl-1">{row.original.edad}</div>,
  },
  {
    accessorKey: "patología",
    header: "Patología",
    cell: ({ row }) => (
      <div className="text-sm whitespace-normal wrap-break-word">
        {row.original.pathology}
      </div>
    ),
  },
  {
    accessorKey: "paqueteActivo",
    header: "Paquete",
    cell: ({ row }) => (
      <div className="text-sm">
        {row.original.paqueteActivo
          ? packageNames[row.original.paqueteActivo]
          : "Sin paquete"}
      </div>
    ),
  },
  {
    accessorKey: "sesiones",
    header: "Sesiones",
    cell: ({ row }) => (
      <div className="text-sm pl-1.5">{row.original.sesiones}</div>
    ),
  },

  {
    accessorKey: "estatusCliente",
    header: "Estatus Cliente",
    enableColumnFilter: true,
    filterFn: (row, columnId, filterValue) => {
      if (!filterValue) return true;
      return String(row.getValue(columnId)) === String(filterValue);
    },
    cell: ({ row }) => (
      <>
        {row.original.estatusCliente === "Activo" && (
          <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
            <IconCircleCheckFilled className="text-green-500 dark:text-emerald-400" />
            Activo
          </Badge>
        )}
        {row.original.estatusCliente === "Inactivo" && (
          <Badge
            variant="outline"
            className="gap-1.5 p-4 py-2 text-sm bg-gray-50 text-black dark:bg-neutral-900 dark:text-white"
          >
            <IconX className="text-destructive dark:text-pink-400" />
            Inactivo
          </Badge>
        )}
      </>
    ),
  },
  {
    accessorKey: "estatusPaquete",
    header: "Estatus Paquete",
    cell: ({ row }) => (
      <>
        {row.original.estatusPaquete === "Activo" ? (
          row.original.adeudo <= 0 ? (
            <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
              <IconCircleCheckFilled className="text-blue-500 dark:text-cyan-400" />
              Activo/Pagado
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
              <IconCircleCheckFilled className="text-destructive dark:text-pink-500" />
              Activo/Adeudo
            </Badge>
          )
        ) : (
          // <div className="text-sm text-muted-foreground pl-2">Sin paquete</div>
          <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
            <IconCircleCheckFilled />
            Sin paquete
          </Badge>
        )}
      </>
    ),
  },

  {
    accessorKey: "adeudo",
    header: "Adeudo",
    cell: ({ row }) => {
      const { adeudo, paqueteActivo } = row.original;
      const isPaid = adeudo === 0;
      const hasPackage = !!paqueteActivo;

      return (
        <div
          className={cn("font-semibold", {
            "text-base": isPaid,
            "text-lg": !isPaid,
            "text-red-500 dark:text-destructive": adeudo > 0,
            "text-blue-500 dark:text-blue-300": adeudo <= 0,
            "text-muted-foreground dark:text-muted-foreground font-normal text-[15px]": !hasPackage,
          })}
        >
          {adeudo !== 0
            ? `$${adeudo}`
            : !hasPackage
              ? "Sin paquete"
              : "Pagado"}
        </div>
      );
    },
  },
  {
    accessorKey: "Cita",
    header: "Próxima Cita",
    cell: ({ row }) => {
      const date = row.original.siguienteSesion;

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
              isOverdue ? "text-destructive/90 dark:text-destructive dark:brightness-110" : "text-blue-500/90 dark:text-blue-300"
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
