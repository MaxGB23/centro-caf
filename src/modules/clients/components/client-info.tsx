"use client"

import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Edit } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/core/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/card"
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
import { Textarea } from "@/core/ui/textarea"

import { updateClient } from "@/modules/clients/actions/update-client"

interface ClientInfoProps {
  client: {
    id: string
    name: string
    age: number
    email: string | null
    phone: string | null
    patologia: string
    notes: string | null
    status: string
  }
}

const updateClientSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  age: z.coerce.number().min(1, "La edad es requerida"),
  patologia: z.string().min(1, "La patología es requerida"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  status: z.enum(["Activo", "Inactivo"]),
})

type UpdateClientFormValues = z.input<typeof updateClientSchema>

export function ClientInfo({ client }: ClientInfoProps) {
  const [openEditInfo, setOpenEditInfo] = useState(false)
  const [isUpdatingClient, setIsUpdatingClient] = useState(false)

  const editInfoForm = useForm<UpdateClientFormValues>({
    resolver: zodResolver(updateClientSchema),
    defaultValues: {
      name: client.name,
      age: client.age,
      patologia: client.patologia,
      email: client.email || "",
      phone: client.phone || "",
      notes: client.notes || "",
      status: client.status as "Activo" | "Inactivo",
    },
  })

  useEffect(() => {
    editInfoForm.reset({
      name: client.name,
      age: client.age,
      patologia: client.patologia,
      email: client.email || "",
      phone: client.phone || "",
      notes: client.notes || "",
      status: client.status as "Activo" | "Inactivo",
    })
  }, [client, editInfoForm])

  async function onSubmitEditInfo(data: UpdateClientFormValues) {
    setIsUpdatingClient(true)

    try {
      await updateClient({
        id: client.id,
        name: data.name,
        age: Number(data.age),
        patologia: data.patologia, // Schema mismatch: form uses 'patologia', action expects 'patologia' (mapped correctly in action if needed, or matched in schema)
        // Wait, action schema expects 'patologia' too? 
        // In update-client.ts schema has 'patologia'.
        email: data.email,
        phone: data.phone,
        notes: data.notes,
        status: data.status,
      })

      toast.success("Información actualizada correctamente")
      setOpenEditInfo(false)
    } catch (error: any) {
      toast.error(error.message || "Error al actualizar la información")
    } finally {
      setIsUpdatingClient(false)
    }
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Datos del cliente</CardTitle>
          <CardDescription className="mt-2 mb-2">Información personal y médica</CardDescription>
        </div>
        <Dialog open={openEditInfo} onOpenChange={setOpenEditInfo}>
          <DialogTrigger asChild>
            <Button variant="outline" size="lg">
              <Edit className="h-4 w-4 mr-2" />
              Editar
            </Button>
          </DialogTrigger>
          <DialogContent scrollable>
            <form onSubmit={editInfoForm.handleSubmit(onSubmitEditInfo)} className="flex flex-col h-full overflow-hidden">
              <DialogHeader className="p-6 pb-2">
                <DialogTitle>Editar información del cliente</DialogTitle>
                <DialogDescription>
                  Actualiza los datos personales y médicos del cliente
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
                <FieldGroup>
                  <Controller
                    control={editInfoForm.control}
                    name="name"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="edit-name">Nombre completo<span className="text-red-500">*</span></FieldLabel>
                        <Input {...field} id="edit-name" />
                        {fieldState.error && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <Controller
                      control={editInfoForm.control}
                      name="age"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel className="gap-0.5" htmlFor="edit-age">Edad<span className="text-red-500">*</span></FieldLabel>
                          <Input
                            {...field}
                            id="edit-age"
                            type="number"
                            value={(field.value as number | string) ?? ""}
                            onChange={e => field.onChange(e.target.value)}
                          />
                          {fieldState.error && <FieldError errors={[fieldState.error]} />}
                        </Field>
                      )}
                    />
                    <Controller
                      control={editInfoForm.control}
                      name="phone"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="edit-phone">Teléfono (opcional)</FieldLabel>
                          <Input {...field} id="edit-phone" />
                          {fieldState.error && <FieldError errors={[fieldState.error]} />}
                        </Field>
                      )}
                    />
                  </div>

                  <Controller
                    control={editInfoForm.control}
                    name="email"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="edit-email">Email (opcional)</FieldLabel>
                        <Input {...field} id="edit-email" type="email" />
                        {fieldState.error && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />

                  <Controller
                    control={editInfoForm.control}
                    name="patologia"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="edit-patologia">Patología<span className="text-red-500">*</span></FieldLabel>
                        <Input {...field} id="edit-patologia" />
                        {fieldState.error && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />

                  <Controller
                    control={editInfoForm.control}
                    name="notes"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="edit-notes">Notas (opcional)</FieldLabel>
                        <Textarea {...field} id="edit-notes" rows={4} />
                        {fieldState.error && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />

                  <Controller
                    control={editInfoForm.control}
                    name="status"
                    render={({ field }) => (
                      <div className="grid gap-2">
                        <Label htmlFor="edit-status">Estatus</Label>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <SelectTrigger className="w-1/2" id="edit-status">
                            <SelectValue placeholder="Selecciona el estatus" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Activo">Activo</SelectItem>
                            <SelectItem value="Inactivo">Inactivo</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  />
                </FieldGroup>
              </div>
              <DialogFooter className="p-6 pt-2">
                <Button variant="outline" type="button" onClick={() => setOpenEditInfo(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={isUpdatingClient}>
                  {isUpdatingClient ? "Guardando..." : "Guardar cambios"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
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
              <p className="font-medium mt-1 text-destructive">No proporcionado</p>
            )}
          </div>
          <div>
            <Label className="text-muted-foreground">Teléfono</Label>
            {client.phone ? (
              <p className="font-medium mt-1">{client.phone}</p>
            ) : (
              <p className="font-medium mt-1 text-destructive">No proporcionado</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <Label className="text-muted-foreground">Patología</Label>
            <p className="font-medium mt-1">{client.patologia}</p>
          </div>
          <div className="sm:col-span-2">
            <Label className="text-muted-foreground">Notas</Label>
            <p className="text-sm mt-1 leading-relaxed">{client.notes || "Sin notas"}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
