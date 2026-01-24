"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import { deleteUser } from "../../actions/delete-user";

interface DeleteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
}

export function DeleteUserDialog({
  open,
  onOpenChange,
  userId,
}: DeleteUserDialogProps) {
  const [isPending, startTransition] = useTransition();

  function onDelete() {
    startTransition(async () => {
      const result = await deleteUser({ id: userId });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Usuario eliminado correctamente");
      onOpenChange(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen && isPending) return;
        onOpenChange(newOpen);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Estás seguro?</DialogTitle>
          <DialogDescription className="py-4">
            Esta acción no se puede deshacer. Esto eliminará permanentemente al
            usuario del sistema.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <LoadingButton
            variant="destructive"
            onClick={onDelete}
            loading={isPending}
            loadingText="Eliminando..."
          >
            Eliminar usuario
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
