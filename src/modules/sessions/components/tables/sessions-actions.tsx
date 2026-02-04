"use client";

import { Edit, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";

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
