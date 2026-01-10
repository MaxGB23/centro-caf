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
import { getActivePackageDefinitions } from "@/modules/package-definitions/queries"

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
  packageType: z.string().min(1, "El tipo de paquete es requerido"),
  totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  status: z.enum(["Activo", "Terminado", "Adeudo", "Pagado"]), // Expanded to match PackageStatus enum if needed, or keeping simple
})

type EditPackageFormValues = z.input<typeof editPackageSchema>

export function EditPackageDialog({ package: pkg, clientId, open, onOpenChange }: EditPackageDialogProps) {
  const [isEditingPackage, setIsEditingPackage] = useState(false)
  const [availablePackages, setAvailablePackages] = useState<{ id: string; name: string; price: number }[]>([])

  const editPackageForm = useForm<EditPackageFormValues>({
    resolver: zodResolver(editPackageSchema),
    defaultValues: {
      packageType: "S1",
      totalPrice: 0,
      status: "Activo",
    },
  })

  useEffect(() => {
    if (open) {
      getActivePackageDefinitions()
        .then(setAvailablePackages)
        .catch(console.error)
    }
  }, [open])

  useEffect(() => {
    if (pkg && open) {
      editPackageForm.reset({
        packageType: pkg.type,
        totalPrice: pkg.cost,
        status: pkg.status as any,
      })
    }
  }, [pkg, open, editPackageForm])

  // Watch package type to update price in edit form
  const watchedEditPackageType = editPackageForm.watch("packageType")

  // Track if this is a manual user change or initial load/reset
  // A simple way is to check if the new type matches the definitions price
  useEffect(() => {
    if (!open) return

    const selectedPkg = availablePackages.find(p => p.id === watchedEditPackageType)
    if (selectedPkg) {
      // Only auto-update price if the type changed from the original pkg type
      // OR if we want to enforce current pricing on type change. 
      // User behavior expectation: if I change type, update price.
      if (pkg && watchedEditPackageType !== pkg.type) {
        editPackageForm.setValue("totalPrice", selectedPkg.price)
      }
    }
  }, [watchedEditPackageType, open, availablePackages, editPackageForm, pkg])

  async function onSubmitEditPackage(data: EditPackageFormValues) {
    if (!pkg) return
    setIsEditingPackage(true)

    try {
      await updatePackage({
        packageId: pkg.id,
        clientId: clientId,
        packageType: data.packageType,
        totalPrice: Number(data.totalPrice),
        status: data.status as any,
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
                        <SelectValue placeholder="Selecciona el tipo">
                          {/* Fallback to show current type name if not in available list (e.g. legacy/inactive) */}
                          {availablePackages.find(p => p.id === field.value)?.name || field.value}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {availablePackages.map((pkg) => (
                          <SelectItem key={pkg.id} value={pkg.id}>
                            {pkg.name} - ${pkg.price}
                          </SelectItem>
                        ))}
                        {/* Ensure the current package type is an option even if inactive/not in list, to prevent selection reset issues */}
                        {pkg && !availablePackages.find(p => p.id === pkg.type) && (
                          <SelectItem value={pkg.type} disabled>
                            {pkg.type} (Inactivo/Legado)
                          </SelectItem>
                        )}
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
                        <SelectItem value="Adeudo">Adeudo</SelectItem>
                        <SelectItem value="Pagado">Pagado</SelectItem>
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
