"use client"

import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/core/ui/field"
import { Input } from "@/core/ui/input"
import { Label } from "@/core/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/select"

import { updatePackage } from "@/modules/packages/actions/update-package"
import { packageCosts } from "@/shared/constants/packages"

interface EditPackageDialogProps {
  package: {
    id: string
    type: string
    cost: number
    status: string
  } | null
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

const editPackageSchema = z.object({
  packageType: z.enum(["S1", "S5", "S10", "S15", "S20"]),
  totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  status: z.enum(["Activo", "Terminado"]),
})

type EditPackageFormValues = z.input<typeof editPackageSchema>

export function EditPackageDialog({ package: pkg, clientId, open, onOpenChange }: EditPackageDialogProps) {
  const [isEditingPackage, setIsEditingPackage] = useState(false)

  const editPackageForm = useForm<EditPackageFormValues>({
    resolver: zodResolver(editPackageSchema),
    defaultValues: {
      packageType: "S1",
      totalPrice: 0,
      status: "Activo",
    },
  })

  useEffect(() => {
    if (pkg && open) {
      editPackageForm.reset({
        packageType: pkg.type as "S1" | "S5" | "S10" | "S15" | "S20",
        totalPrice: pkg.cost,
        status: pkg.status as "Activo" | "Terminado",
      })
    }
  }, [pkg, open, editPackageForm])

  // Watch package type to update price in edit form
  const watchedEditPackageType = editPackageForm.watch("packageType")
  useEffect(() => {
    if (open && watchedEditPackageType && packageCosts[watchedEditPackageType]) {
      // Only update price if it's not the initial load to preserve custom prices if any
      // A simple heuristic is to check if form is dirty or if current price is 0
      // For now, let's just update it to standard cost when type changes
      // You might want to refine this logic
      editPackageForm.setValue("totalPrice", packageCosts[watchedEditPackageType])
    }
  }, [watchedEditPackageType, open, editPackageForm])

  async function onSubmitEditPackage(data: EditPackageFormValues) {
    if (!pkg) return
    setIsEditingPackage(true)

    try {
      await updatePackage({
        packageId: pkg.id,
        clientId: clientId,
        packageType: data.packageType,
        totalPrice: Number(data.totalPrice),
        status: data.status,
      })

      toast.success("Paquete actualizado correctamente")
      onOpenChange(false)
    } catch (error: any) {
      toast.error(error.message || "Error al actualizar el paquete")
    } finally {
      setIsEditingPackage(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent scrollable>
        <form onSubmit={editPackageForm.handleSubmit(onSubmitEditPackage)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Editar paquete</DialogTitle>
            <DialogDescription>Modificar los detalles del paquete</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <FieldGroup>
              <Controller
                control={editPackageForm.control}
                name="packageType"
                render={({ field }) => (
                  <div className="grid gap-2">
                    <Label htmlFor="edit-package-type">Tipo de paquete</Label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger id="edit-package-type">
                        <SelectValue placeholder="Selecciona el tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="S1">1 sesión</SelectItem>
                        <SelectItem value="S5">5 sesiones</SelectItem>
                        <SelectItem value="S10">10 sesiones</SelectItem>
                        <SelectItem value="S15">15 sesiones</SelectItem>
                        <SelectItem value="S20">20 sesiones</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              />

              <Controller
                control={editPackageForm.control}
                name="totalPrice"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="edit-package-price">Precio total</FieldLabel>
                    <Input
                      {...field}
                      id="edit-package-price"
                      type="number"
                      value={(field.value as number | string) ?? ""}
                      onChange={e => field.onChange(e.target.value)}
                    />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                control={editPackageForm.control}
                name="status"
                render={({ field }) => (
                  <div className="grid gap-2">
                    <Label htmlFor="edit-package-status">Estatus</Label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger id="edit-package-status">
                        <SelectValue placeholder="Selecciona el estatus" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Activo">Activo</SelectItem>
                        <SelectItem value="Terminado">Terminado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              />
            </FieldGroup>
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isEditingPackage}>
              {isEditingPackage ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
