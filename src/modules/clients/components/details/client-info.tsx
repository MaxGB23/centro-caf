"use client";

import { Edit } from "lucide-react";
import { useState } from "react";
import { Button } from "@/core/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import { Label } from "@/core/ui/label";
import { EditClientDialog } from "../dialogs/edit-client-dialog";
import type { ClientStatus } from "./client-detail-view";

interface ClientInfoProps {
  client: {
    id: string;
    name: string;
    age: number;
    pathology: string;
    email: string | null;
    phone: string | null;
    notes: string | null;
    status: ClientStatus;
  };
}

export function ClientInfo({ client }: ClientInfoProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Datos del cliente</CardTitle>
          <CardDescription className="mt-2 mb-2">
            Información personal y médica
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="lg"
          onClick={() => setIsEditDialogOpen(true)}
        >
          <Edit className="h-4 w-4 mr-2" />
          Editar
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <Label className="text-muted-foreground mb-2">Nombre</Label>
            <p className="font-medium mt-1">{client.name}</p>
          </div>
          <div>
            <Label className="text-muted-foreground">Edad</Label>
            <p className="font-medium mt-1">{client.age} años</p>
          </div>
          <div>
            <Label className="text-muted-foreground">Email</Label>
            {client.email ? (
              <p className="font-medium mt-1 truncate">{client.email}</p>
            ) : (
              <p className="font-medium mt-1 text-destructive">
                No proporcionado
              </p>
            )}
          </div>
          <div>
            <Label className="text-muted-foreground">Teléfono</Label>
            {client.phone ? (
              <p className="font-medium mt-1">{client.phone}</p>
            ) : (
              <p className="font-medium mt-1 text-destructive">
                No proporcionado
              </p>
            )}
          </div>
          <div className="sm:col-span-2">
            <Label className="text-muted-foreground">Patología</Label>
            <p className="font-medium mt-1">{client.pathology}</p>
          </div>
          <div className="sm:col-span-2">
            <Label className="text-muted-foreground">Notas</Label>
            <p className="text-sm mt-1 leading-relaxed">
              {client.notes || "Sin notas"}
            </p>
          </div>
        </div>
      </CardContent>

      <EditClientDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        client={client}
      />
    </Card>
  );
}
