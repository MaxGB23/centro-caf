"use client"

import { useTransition } from "react"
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
import { formatSessionTimeInput } from "@/shared/utils/format"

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
  const [isPending, startTransition] = useTransition()

  const sessionForm = useForm<SessionFormValues>({
    resolver: zodResolver(createSessionSchema),
    defaultValues: {
      sessionDate: getLocalDateInputValue(),
      sessionTime: formatSessionTimeInput(new Date()),
      status: "Asistida",
    },
  })

  function onSubmitSession(data: SessionFormValues) {
    if (!packageId) {
      toast.error("Error interno: No se identificó el paquete. Vuelve a intentarlo")
      return
    }

    startTransition(async () => {
      // Combine date and time
      const { sessionDate, sessionTime, status } = data
      const dateTimeString = `${sessionDate}T${sessionTime}:00`
      const sessionDateObj = new Date(dateTimeString)

      const result = await createSession({
        packageId,
        sessionDate: sessionDateObj,
        status: status as "Pendiente" | "Asistida" | "Cancelada",
      })

      if (!result.success) {
        toast.error(result.error)
        return
      }

      toast.success("Sesión registrada correctamente")
      sessionForm.reset()
      onOpenChange(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent scrollable>
        <form onSubmit={sessionForm.handleSubmit(onSubmitSession)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Agregar sesión</DialogTitle>
            <DialogDescription>Registrar asistencia a una sesión</DialogDescription>
          </DialogHeader>
          <fieldset disabled={isPending} className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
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
          </fieldset>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Guardando..." : "Guardar sesión"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
