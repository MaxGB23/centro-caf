"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { Input } from "@/core/ui/input";
import { Label } from "@/core/ui/label";
import { createPackageDef } from "../../actions/create-package-def";

interface CreatePackageDefDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreatePackageDefDialog({
  open,
  onOpenChange,
}: CreatePackageDefDialogProps) {
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const data = {
      id: formData.get("id") as string,
      name: formData.get("name") as string,
      sessions: formData.get("sessions") as string,
      price: formData.get("price") as string,
      description: formData.get("description") as string,
    };

    startTransition(async () => {
      // Zod schema will handle coercion from string to number
      const result = await createPackageDef(data as any);

      if (result.success) {
        toast.success("Tipo de paquete creado correctamente");
        onOpenChange(false);
        e.currentTarget.reset();
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Tipo de Paquete</DialogTitle>
          <DialogDescription>
            Define un nuevo paquete base para ofrecer a los clientes.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="id">Código (ID)</Label>
            <Input
              id="id"
              name="id"
              placeholder="Ej: S12, P-VERANO"
              required
            />
            <p className="text-sm text-muted-foreground">
              Identificador único interno. Solo letras, números y guiones.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Nombre Visible</Label>
            <Input
              id="name"
              name="name"
              placeholder="Ej: 12 Sesiones Oferta"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sessions">Nº Sesiones</Label>
              <Input
                id="sessions"
                name="sessions"
                type="number"
                defaultValue="1"
                min="1"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">Precio Base ($)</Label>
              <Input
                id="price"
                name="price"
                type="number"
                defaultValue="0"
                min="0"
                step="0.01"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción (Opcional)</Label>
            <Input
              id="description"
              name="description"
              placeholder="Detalles extra..."
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crear Paquete
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
