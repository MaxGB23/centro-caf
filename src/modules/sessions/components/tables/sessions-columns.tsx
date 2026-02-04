"use client";

import { IconCircleCheckFilled, IconClockHour4Filled, IconXboxXFilled } from "@tabler/icons-react";
import { ColumnDef } from "@tanstack/react-table";
import { Calendar } from "lucide-react";

import { Badge } from "@/core/ui/badge";

import { type PackageType } from "@/modules/packages/schemas";
import { type SessionStatus } from "@/modules/sessions/schemas";
import { packageNames } from "@/shared/constants/packages";
import { formatDate, formatTime } from "@/shared/utils/format";

import { SessionActions } from "./sessions-actions";
import { SessionRow } from "./types";

// Columnas estáticas - clientId ya no es necesario (se obtiene de DB en actions)
export const columns: ColumnDef<SessionRow>[] = [
  {
    accessorKey: "sessionNumber",
    header: "Número de sesión",
    cell: ({ row }) => (
      <div className="font-medium">Sesión #{row.getValue("sessionNumber")}</div>
    ),
  },
  {
    accessorKey: "date",
    header: "Fecha",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        {formatDate(row.getValue("date"))}
      </div>
    ),
  },
  {
    accessorKey: "time",
    header: "Hora", // Virtual column, accessor logic handles it or we access original
    accessorFn: (row) => formatTime(row.date),
  },
  {
    accessorKey: "packageType",
    header: "Paquete",
    cell: ({ row }) => {
      const type = row.getValue("packageType") as PackageType;
      return <div>{packageNames[type] || type}</div>;
    },
  },
  {
    accessorKey: "status",
    header: () => <div className="pl-4">Estado</div>,
    cell: ({ row }) => {
      const status = row.getValue("status") as SessionStatus;
      return (
        <div>
          {status === "Asistida" && (
            <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
              <IconCircleCheckFilled className="text-green-400 dark:text-green-300" />
              Asistida
            </Badge>
          )}
          {status === "Pendiente" && (
            <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
              <IconClockHour4Filled className="text-yellow-400 dark:text-yellow-300" />
              Pendiente
            </Badge>
          )}
          {status === "Cancelada" && (
            <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
              <IconXboxXFilled className="text-destructive dark:text-pink-500" />
              Cancelada
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    header: () => <div className="text-center">Acciones</div>,
    cell: ({ row }) => (
      <SessionActions session={row.original} />
    ),
  },
];
