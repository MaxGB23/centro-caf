"use client"

import { useEffect, useTransition } from "react"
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

import { updateSession } from "@/modules/sessions/actions/update-session"
import { formatToLocalInputDate, getLocalDateInputValue } from "@/shared/utils/date-helpers"
import { formatSessionTimeInput } from "@/shared/utils/format"

interface EditSessionDialogProps {
  session: {
    id: string
    date: Date | null
    status: string
  } | null
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

const updateSessionSchema = z.object({
  sessionDate: z.string().refine((date) => !isNaN(Date.parse(date)), { message: "Fecha inválida" }),
  sessionTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Hora inválida"),
  status: z.enum(["Pendiente", "Asistida", "Cancelada"]),
})

type SessionFormValues = z.input<typeof updateSessionSchema>

export function EditSessionDialog({ session, clientId, open, onOpenChange }: EditSessionDialogProps) {
  const [isPending, startTransition] = useTransition()

  const editSessionForm = useForm<SessionFormValues>({
    resolver: zodResolver(updateSessionSchema),
    defaultValues: {
      sessionDate: getLocalDateInputValue(),
      sessionTime: "00:00",
      status: "Asistida",
    },
  })

  useEffect(() => {
    if (session && open) {
      const dateObj = new Date(session.date || new Date())
      editSessionForm.reset({
        sessionDate: formatToLocalInputDate(dateObj),
        sessionTime: formatSessionTimeInput(dateObj),
        status: session.status as "Pendiente" | "Asistida" | "Cancelada",
      })
    }
  }, [session, open, editSessionForm])

  function onSubmitEditSession(data: SessionFormValues) {
    if (!session) {
      toast.error("Error interno: No se identificó la sesión. Vuelve a intentarlo")
      return
    }

    startTransition(async () => {
      // Combine date and time
      const { sessionDate, sessionTime, status } = data
      const dateTimeString = `${sessionDate}T${sessionTime}:00`
      const sessionDateObj = new Date(dateTimeString)

      const result = await updateSession({
        sessionId: session.id,
        sessionDate: sessionDateObj,
        status: status as "Pendiente" | "Asistida" | "Cancelada",
        clientId: clientId,
      })

      if (!result.success) {
        toast.error(result.error)
        return
      }

      toast.success("Sesión actualizada correctamente")
      onOpenChange(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent scrollable>
        <form onSubmit={editSessionForm.handleSubmit(onSubmitEditSession)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Editar sesión</DialogTitle>
            <DialogDescription>Modificar los detalles de la sesión</DialogDescription>
          </DialogHeader>
          <fieldset disabled={isPending} className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <FieldGroup>
              <div className="grid grid-cols-2 gap-4">
                <Controller
                  control={editSessionForm.control}
                  name="sessionDate"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="edit-session-date">Fecha</FieldLabel>
                      <Input {...field} id="edit-session-date" type="date" />
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  control={editSessionForm.control}
                  name="sessionTime"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="edit-session-time">Hora</FieldLabel>
                      <Input {...field} id="edit-session-time" type="time" />
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>

              <Controller
                control={editSessionForm.control}
                name="status"
                render={({ field }) => (
                  <div className="grid gap-2">
                    <Label htmlFor="edit-session-status">Estatus</Label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger id="edit-session-status">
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
              {isPending ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
