"use client";

import { IconCircleCheckFilled } from "@tabler/icons-react";
import { Calendar, Edit, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/table";
import { DeleteSessionDialog } from "@/modules/sessions/components/delete-session-dialog";
import { EditSessionDialog } from "@/modules/sessions/components/edit-session-dialog";

import { packageNames } from "@/shared/constants/packages";
import { formatDate, formatTime } from "@/shared/utils/format";

interface SessionsListProps {
  clientId: string;
  sessions: {
    id: string;
    sessionNumber: number;
    date: Date | null;
    packageId: string;
    packageType: string;
    status: string;
  }[];
}

export function SessionsList({
  clientId,
  sessions,
  onShowAll,
  isLoadingMore = false,
  showLoadMore = false,
}: SessionsListProps & {
  onShowAll: () => void;
  isLoadingMore?: boolean;
  showLoadMore?: boolean;
}) {
  const [selectedSession, setSelectedSession] = useState<
    (typeof sessions)[0] | null
  >(null);
  const [openEditSession, setOpenEditSession] = useState(false);
  const [openDeleteSession, setOpenDeleteSession] = useState(false);

  const onEditSessionClick = (session: (typeof sessions)[0]) => {
    setSelectedSession(session);
    setOpenEditSession(true);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de sesiones</CardTitle>
        <CardDescription>
          Registro de todas las sesiones realizadas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Número de sesión</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Hora</TableHead>
              <TableHead>Paquete</TableHead>
              <TableHead className="pl-10">Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sessions.map((session) => (
              <TableRow key={session.id}>
                <TableCell className="font-medium">
                  Sesión #{session.sessionNumber}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatDate(session.date)}
                  </div>
                </TableCell>
                <TableCell>{formatTime(session.date)}</TableCell>
                <TableCell>
                  {packageNames[session.packageType] || session.packageType}
                </TableCell>
                <TableCell className="">
                  {session.status === "Asistida" && (
                    <Badge
                      variant="outline"
                      className="gap-1.5 p-4 py-2 text-sm"
                    >
                      <IconCircleCheckFilled className="text-green-400 dark:text-green-300" />
                      Asistida
                    </Badge>
                  )}
                  {session.status === "Pendiente" && (
                    <Badge
                      variant="outline"
                      className="gap-1.5 p-4 py-2 text-sm"
                    >
                      <IconCircleCheckFilled className="text-yellow-400 dark:text-yellow-300" />
                      Pendiente
                    </Badge>
                  )}
                  {session.status === "Cancelada" && (
                    <Badge
                      variant="outline"
                      className="gap-1.5 p-4 py-2 text-sm"
                    >
                      <IconCircleCheckFilled className="text-destructive dark:text-pink-500" />
                      Cancelada
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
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
                        onClick={() => onEditSessionClick(session)}
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Editar sesión
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => {
                          setSelectedSession(session);
                          setOpenDeleteSession(true);
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4 text-destructive" />
                        Eliminar sesión
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {sessions.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-muted-foreground"
                >
                  No hay sesiones registradas
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {showLoadMore && (
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              onClick={onShowAll}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? "Cargando..." : "Mostrar todo el historial"}
            </Button>
          </div>
        )}

        <EditSessionDialog
          session={selectedSession}
          clientId={clientId}
          open={openEditSession}
          onOpenChange={setOpenEditSession}
        />

        <DeleteSessionDialog
          sessionId={selectedSession?.id}
          clientId={clientId}
          open={openDeleteSession}
          onOpenChange={setOpenDeleteSession}
        />
      </CardContent>
    </Card >
  );
}
