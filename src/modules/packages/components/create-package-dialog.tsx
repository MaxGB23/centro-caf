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

import { createPackage } from "@/modules/packages/actions/create-package"
import { getLocalDateInputValue, parseDateOnly } from "@/shared/utils/date-helpers"
import { getActivePackageDefinitions } from "@/modules/package-definitions/queries"

interface CreatePackageDialogProps {
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

const createPackageSchema = z.object({
  clientId: z.string().uuid(),
  packageType: z.string().min(1, "Selecciona un tipo de paquete"),
  totalPrice: z.coerce.number().min(0, "El precio es requerido"),
  startDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
})

type PackageFormValues = z.input<typeof createPackageSchema>

export function CreatePackageDialog({ clientId, open, onOpenChange }: CreatePackageDialogProps) {
  const [isCreatingPackage, setIsCreatingPackage] = useState(false)
  const [availablePackages, setAvailablePackages] = useState<{ id: string; name: string; price: number }[]>([])

  const packageForm = useForm<PackageFormValues>({
    resolver: zodResolver(createPackageSchema),
    defaultValues: {
      clientId: clientId,
      packageType: "",
      totalPrice: 0,
      startDate: getLocalDateInputValue(),
    },
  })

  // Load available packages on mount
  useEffect(() => {
    if (open) {
      getActivePackageDefinitions()
        .then((packages) => {
          setAvailablePackages(packages)
        })
        .catch((err) => {
          console.error("Failed to load packages", err)
          toast.error("Error cargando los tipos de paquetes")
        })
    }
  }, [open])

  // Watch package type to update price
  const watchedPackageType = packageForm.watch("packageType")
  useEffect(() => {
    const selectedPkg = availablePackages.find(p => p.id === watchedPackageType)
    if (selectedPkg) {
      packageForm.setValue("totalPrice", selectedPkg.price)
    }
  }, [watchedPackageType, availablePackages, packageForm])

  async function onSubmitPackage(data: PackageFormValues) {
    setIsCreatingPackage(true)

    try {
      const formattedData = {
        clientId: data.clientId,
        packageType: data.packageType as any, // Temporary cast until DB migration is applied fully
        totalPrice: Number(data.totalPrice),
        startDate: parseDateOnly(data.startDate),
      }

      await createPackage(formattedData)

      toast.success("Paquete creado correctamente")
      packageForm.reset({
        clientId: clientId,
        packageType: "",
        totalPrice: 0,
        startDate: getLocalDateInputValue(),
      })
      onOpenChange(false)
    } catch (error: any) {
      toast.error(error.message || "Error al crear el paquete")
    } finally {
      setIsCreatingPackage(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent scrollable>
        <form onSubmit={packageForm.handleSubmit(onSubmitPackage)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Agregar nuevo paquete</DialogTitle>
            <DialogDescription>Crea un nuevo paquete de sesiones para el cliente</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <FieldGroup>
              <Controller
                control={packageForm.control}
                name="packageType"
                render={({ field }) => (
                  <div className="grid gap-4">
                    <Label htmlFor="package-type">Tipo de paquete</Label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger id="package-type">
                        <SelectValue placeholder="Selecciona un paquete" />
                      </SelectTrigger>
                      <SelectContent>
                        {availablePackages.map((pkg) => (
                          <SelectItem key={pkg.id} value={pkg.id}>
                            {pkg.name} - ${pkg.price}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {packageForm.formState.errors.packageType && (
                      <p className="text-sm text-red-500">{packageForm.formState.errors.packageType.message}</p>
                    )}
                  </div>
                )}
              />

              <div className="grid gap-6">
                <Controller
                  control={packageForm.control}
                  name="totalPrice"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="package-price">Costo total</FieldLabel>
                      <Input
                        {...field}
                        id="package-price"
                        type="number"
                        value={(field.value as number | string) ?? ""}
                        onChange={e => field.onChange(e.target.value)}
                      />
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />

                <Controller
                  control={packageForm.control}
                  name="startDate"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="package-date">Fecha de inicio</FieldLabel>
                      <Input {...field} id="package-date" type="date" />
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
            </FieldGroup>
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isCreatingPackage}>
              {isCreatingPackage ? "Guardando..." : "Guardar paquete"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
