"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/core/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog"

import { deletePackage } from "@/modules/packages/actions/delete-package"

interface DeletePackageDialogProps {
  packageId: string | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeletePackageDialog({ packageId, open, onOpenChange }: DeletePackageDialogProps) {
  const [isDeletingPackage, setIsDeletingPackage] = useState(false)

  async function onDeletePackage() {
    if (!packageId) return
    setIsDeletingPackage(true)

    const res = await deletePackage({ packageId: packageId })

    setIsDeletingPackage(false)
    if (res.error) {
      toast.error(res.error)
    } else {
      toast.success("Paquete eliminado correctamente")
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Estás seguro?</DialogTitle>
          <DialogDescription>
            Esta acción no se puede deshacer. Se eliminará el paquete y todos los registros asociados.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant="destructive" onClick={onDeletePackage} disabled={isDeletingPackage}>
            {isDeletingPackage ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
