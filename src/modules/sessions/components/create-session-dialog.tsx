"use client"

import { useState } from "react"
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

import { createSession } from "@/modules/sessions/actions/create-session"
import { getLocalDateInputValue } from "@/shared/utils/date-helpers"

interface CreateSessionDialogProps {
  packageId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const createSessionSchema = z.object({
  sessionDate: z.string().refine((date) => !isNaN(Date.parse(date)), { message: "Fecha inválida" }),
  sessionTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Hora inválida"),
  status: z.enum(["Pendiente", "Asistida", "Cancelada"]),
})

type SessionFormValues = z.input<typeof createSessionSchema>

export function CreateSessionDialog({ packageId, open, onOpenChange }: CreateSessionDialogProps) {
  const [isCreatingSession, setIsCreatingSession] = useState(false)

  const sessionForm = useForm<SessionFormValues>({
    resolver: zodResolver(createSessionSchema),
    defaultValues: {
      sessionDate: getLocalDateInputValue(),
      sessionTime: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false }).slice(0, 5),
      status: "Asistida",
    },
  })

  async function onSubmitSession(data: SessionFormValues) {
    if (!packageId) return
    setIsCreatingSession(true)

    // Combine date and time
    const dateTimeString = `${data.sessionDate}T${data.sessionTime}:00`
    const sessionDate = new Date(dateTimeString)

    const res = await createSession({
      packageId: packageId,
      sessionDate: sessionDate,
      status: data.status as "Pendiente" | "Asistida" | "Cancelada",
    })

    setIsCreatingSession(false)
    if (res.error) {
      toast.error(res.error)
    } else {
      toast.success("Sesión registrada correctamente")
      sessionForm.reset()
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={sessionForm.handleSubmit(onSubmitSession)}>
          <DialogHeader>
            <DialogTitle>Agregar sesión</DialogTitle>
            <DialogDescription>Registrar asistencia a una sesión</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <FieldGroup>
              <div className="grid grid-cols-2 gap-4">
                <Controller
                  control={sessionForm.control}
                  name="sessionDate"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="session-date">Fecha</FieldLabel>
                      <Input {...field} id="session-date" type="date" />
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  control={sessionForm.control}
                  name="sessionTime"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="session-time">Hora</FieldLabel>
                      <Input {...field} id="session-time" type="time" />
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>

              <Controller
                control={sessionForm.control}
                name="status"
                render={({ field }) => (
                  <div className="grid gap-2">
                    <Label htmlFor="session-status">Estatus</Label>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger id="session-status">
                        <SelectValue placeholder="Selecciona el estatus" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Asistida">Asistida</SelectItem>
                        <SelectItem value="Pendiente">Pendiente</SelectItem>
                        <SelectItem value="Cancelada">Cancelada</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              />
            </FieldGroup>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isCreatingSession}>
              {isCreatingSession ? "Guardando..." : "Guardar sesión"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
