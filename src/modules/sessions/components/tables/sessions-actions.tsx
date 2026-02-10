"use client";

import { CheckCircle, Edit, MoreHorizontal, Trash2, XCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";

import { useSessionStatus } from "../../hooks/use-session-status";
import { DeleteSessionDialog } from "../delete-session-dialog";
import { EditSessionDialog } from "../edit-session-dialog";
import { SessionRow } from "./types";

interface SessionActionsProps {
  session: SessionRow;
  // clientId removido - se obtiene de DB en las actions
}

export function SessionActions({ session }: SessionActionsProps) {
  const [openEditSession, setOpenEditSession] = useState(false);
  const [openDeleteSession, setOpenDeleteSession] = useState(false);
  const { isPending, updateStatus } = useSessionStatus();

  return (
    <div className="text-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0" disabled={isPending}>
            <span className="sr-only">Abrir menú</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Acciones</DropdownMenuLabel>

          {session.status === "Pendiente" && (
            <>
              <DropdownMenuItem
                onClick={() => updateStatus(session.id, "Asistida")}
              >
                <CheckCircle className="mr-2 h-4 w-4 text-blue-500 dark:text-green-300" />
                Marcar Asistida
              </DropdownMenuItem>
              <DropdownMenuItem
                className=""
                onClick={() => updateStatus(session.id, "Cancelada")}
              >
                <XCircle className="mr-2 h-4 w-4 text-destructive dark:brightness-115" />
                Cancelar (libera cupo)
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}

          <DropdownMenuItem onClick={() => setOpenEditSession(true)}>
            <Edit className="mr-2 h-4 w-4 text-blue-500 dark:text-blue-300" />
            Editar sesión
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive focus:text-destructive dark:brightness-115"
            onClick={() => setOpenDeleteSession(true)}
          >
            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
            Eliminar sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditSessionDialog
        session={session}
        open={openEditSession}
        onOpenChange={setOpenEditSession}
      />

      <DeleteSessionDialog
        sessionId={session.id}
        open={openDeleteSession}
        onOpenChange={setOpenDeleteSession}
      />
    </div>
  );
}
