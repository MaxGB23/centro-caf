"use client";

import { useMemo } from "react";
import { Button } from "@/core/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";

import { getColumns, type Session } from "./tables/sessions-columns";

interface SessionsListProps {
  clientId: string;
  sessions: Session[];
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
  const columns = useMemo(() => getColumns(clientId), [clientId]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de sesiones</CardTitle>
        <CardDescription>
          Registro de todas las sesiones realizadas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SimpleDataTable
          data={sessions}
          columns={columns}
          showBorder={false}
          emptyMessage="No hay sesiones registradas"
        />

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
      </CardContent>
    </Card>
  );
}
