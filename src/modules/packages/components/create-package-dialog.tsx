"use client"

import { useState, useEffect, useTransition } from "react"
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
import { packageCosts } from "@/shared/constants/packages"
import { getLocalDateInputValue } from "@/shared/utils/date-helpers"
import { createPackageFormSchema, CreatePackageFormValues } from "../schemas"

interface CreatePackageDialogProps {
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreatePackageDialog({ clientId, open, onOpenChange }: CreatePackageDialogProps) {
  const [isPending, startTransition] = useTransition()

  const packageForm = useForm<CreatePackageFormValues>({
    resolver: zodResolver(createPackageFormSchema),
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

  function onSubmitPackage(data: CreatePackageFormValues) {
    startTransition(async () => {
      await new Promise((resolve) => setTimeout(resolve, 2000))

      const { clientId, packageType, totalPrice, startDate } = data
      const formattedData = {
        clientId,
        packageType,
        totalPrice: Number(totalPrice),
        startDate, // Send as string
      }

      const result = await createPackage(formattedData)

      if (!result.success) {
        toast.error(result.error)
        return
      }

      toast.success("Paquete creado correctamente")
      packageForm.reset({
        clientId: clientId,
        packageType: "S1",
        totalPrice: packageCosts["S1"],
        startDate: getLocalDateInputValue(),
      })
      onOpenChange(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent scrollable>
        <form onSubmit={packageForm.handleSubmit(onSubmitPackage)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Agregar nuevo paquete</DialogTitle>
            <DialogDescription>Crea un nuevo paquete de sesiones para el cliente</DialogDescription>
          </DialogHeader>
          <fieldset disabled={isPending} className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <FieldGroup>
              <Controller
                control={packageForm.control}
                name="packageType"
                render={({ field }) => (
                  <div className="grid gap-4">
                    <Label htmlFor="package-type">Tipo de paquete</Label>
                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isPending}>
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
          </fieldset>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Guardando..." : "Guardar paquete"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
