"use client";

import { IconCircleCheckFilled, IconClockHour4Filled, IconXboxXFilled } from "@tabler/icons-react";
import { ColumnDef } from "@tanstack/react-table";
import { Calendar, Edit, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";

import { packageNames } from "@/shared/constants/packages";
import { formatDate, formatTime } from "@/shared/utils/format";

import { DeleteSessionDialog } from "../delete-session-dialog";
import { EditSessionDialog } from "../edit-session-dialog";

export type Session = {
  id: string;
  sessionNumber: number;
  date: Date | null;
  packageId: string;
  packageType: string;
  status: string;
};

// We need to pass clientId to the actions column components.
// We can achieve this by creating a function that returns the columns,
// or by handling the dialog state in the table component (which would require passing props down)
// However, the cleanest way in this refactor, keeping logic close to usage, is to keep state in the Cell.
// BUT, clientId is external.
// workaround: We can't easily pass external props to column definitions if they are static.
// Solution: We will create a functional column definition that accepts clientId, OR
// we can pass clientId in the data if possible (not ideal to pollute data), OR
// define the columns inside the component (performance hit?), OR
// create a "SessionActions" component that takes the session and clientId, but clientId comes from context or similar?
// Simplest valid approach for now: Export a function `getColumns(clientId: string)`

export const getColumns = (clientId: string): ColumnDef<Session>[] => [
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
      const type = row.getValue("packageType") as string;
      return <div>{packageNames[type] || type}</div>;
    },
  },
  {
    accessorKey: "status",
    header: () => <div className="text-center">Estado</div>,
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      return (
        <div className="text-center">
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
    cell: ({ row }) => {
      const session = row.original;
      const [openEditSession, setOpenEditSession] = useState(false);
      const [openDeleteSession, setOpenDeleteSession] = useState(false);

      return (
        <div className="text-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Abrir menú</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Acciones</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setOpenEditSession(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Editar sesión
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setOpenDeleteSession(true)}
              >
                <Trash2 className="mr-2 h-4 w-4 text-destructive" />
                Eliminar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <EditSessionDialog
            session={session}
            clientId={clientId}
            open={openEditSession}
            onOpenChange={setOpenEditSession}
          />

          <DeleteSessionDialog
            sessionId={session.id}
            clientId={clientId}
            open={openDeleteSession}
            onOpenChange={setOpenDeleteSession}
          />
        </div>
      );
    },
  },
];
