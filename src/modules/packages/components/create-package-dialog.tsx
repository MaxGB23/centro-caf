"use client"

import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/core/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { packageCosts } from "@/shared/constants/packages"
import { getLocalDateInputValue, parseDateOnly } from "@/shared/utils/date-helpers"

interface CreatePackageDialogProps {
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

const createPackageSchema = z.object({
  clientId: z.string().uuid(),
  packageType: z.enum(["S1", "S5", "S10", "S15", "S20"]),
  totalPrice: z.coerce.number().min(0, "El precio es requerido"),
  startDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
})

type PackageFormValues = z.input<typeof createPackageSchema>

export function CreatePackageDialog({ clientId, open, onOpenChange }: CreatePackageDialogProps) {
  const [isCreatingPackage, setIsCreatingPackage] = useState(false)

  const packageForm = useForm<PackageFormValues>({
    resolver: zodResolver(createPackageSchema),
    defaultValues: {
      clientId: clientId,
      packageType: "S1",
      totalPrice: packageCosts["S1"],
      startDate: getLocalDateInputValue(),
    },
  })

  // Watch package type to update price
  const watchedPackageType = packageForm.watch("packageType")
  useEffect(() => {
    if (watchedPackageType && packageCosts[watchedPackageType]) {
      packageForm.setValue("totalPrice", packageCosts[watchedPackageType])
    }
  }, [watchedPackageType, packageForm])

  async function onSubmitPackage(data: PackageFormValues) {
    setIsCreatingPackage(true)

    try {
      const formattedData = {
        clientId: data.clientId,
        packageType: data.packageType,
        totalPrice: Number(data.totalPrice),
        startDate: parseDateOnly(data.startDate),
      }

      await createPackage(formattedData)

      toast.success("Paquete creado correctamente")
      packageForm.reset({
        clientId: clientId,
        packageType: "S1",
        totalPrice: packageCosts["S1"],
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
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger id="package-type">
                        <SelectValue placeholder="Selecciona un paquete" />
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
