"use client";

import { Button } from "@/core/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import { SimpleDataTable } from "@/shared/components/data-table/simple-data-table";

import { columns } from "./sessions-columns";
import type { SessionRow } from "./types";

interface SessionsListProps {
  sessions: SessionRow[];
}

export function SessionsList({
  sessions,
  onShowAll,
  isLoadingMore = false,
  showLoadMore = false,
}: SessionsListProps & {
  onShowAll: () => void;
  isLoadingMore?: boolean;
  showLoadMore?: boolean;
}) {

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
