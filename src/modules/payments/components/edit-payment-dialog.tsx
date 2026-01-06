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
import { Textarea } from "@/core/ui/textarea"

import { updatePayment } from "@/modules/payments/actions/update-payment"
import { formatToUTCInputDate, getLocalDateInputValue, parseDateOnly } from "@/shared/utils/date-helpers"

interface EditPaymentDialogProps {
  payment: {
    id: string
    date: Date
    amount: number
    method: string
    notes: string | null
  } | null
  clientId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

const updatePaymentSchema = z.object({
  amount: z.coerce.number().min(1, "El monto es requerido"),
  paymentDate: z.string().refine((date) => !isNaN(Date.parse(date)), { message: "Fecha inválida" }),
  method: z.enum(["Efectivo", "Otro"]),
  notes: z.string().optional(),
})

type PaymentFormValues = z.input<typeof updatePaymentSchema>

export function EditPaymentDialog({ payment, clientId, open, onOpenChange }: EditPaymentDialogProps) {
  const [isEditingPayment, setIsEditingPayment] = useState(false)

  const editPaymentForm = useForm<PaymentFormValues>({
    resolver: zodResolver(updatePaymentSchema),
    defaultValues: {
      amount: 0,
      paymentDate: getLocalDateInputValue(),
      method: "Efectivo",
      notes: "",
    },
  })

  useEffect(() => {
    if (payment && open) {
      editPaymentForm.reset({
        amount: payment.amount,
        paymentDate: formatToUTCInputDate(payment.date),
        method: payment.method as "Efectivo" | "Otro",
        notes: payment.notes || "",
      })
    }
  }, [payment, open, editPaymentForm])

  async function onSubmitEditPayment(data: PaymentFormValues) {
    if (!payment) return
    setIsEditingPayment(true)

    try {
      await updatePayment({
        paymentId: payment.id,
        amount: Number(data.amount),
        paymentDate: parseDateOnly(data.paymentDate),
        method: data.method as "Efectivo" | "Otro",
        notes: data.notes,
        clientId: clientId,
      })

      toast.success("Pago actualizado correctamente")
      onOpenChange(false)
    } catch (error: any) {
      toast.error(error.message || "Error al actualizar el pago")
    } finally {
      setIsEditingPayment(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent scrollable>
        <form onSubmit={editPaymentForm.handleSubmit(onSubmitEditPayment)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Editar pago</DialogTitle>
            <DialogDescription>Modificar los detalles del pago</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <FieldGroup>
              <Controller
                control={editPaymentForm.control}
                name="amount"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="edit-pay-amount">Monto</FieldLabel>
                    <Input
                      {...field}
                      id="edit-pay-amount"
                      type="number"
                      value={(field.value as number | string) ?? ""}
                      onChange={e => field.onChange(e.target.value)}
                    />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                control={editPaymentForm.control}
                name="paymentDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="edit-pay-date">Fecha</FieldLabel>
                    <Input {...field} id="edit-pay-date" type="date" />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                control={editPaymentForm.control}
                name="method"
                render={({ field }) => (
                  <div className="grid gap-2">
                    <Label htmlFor="edit-pay-method">Método</Label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger id="edit-pay-method">
                        <SelectValue placeholder="Selecciona el método" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Efectivo">Efectivo</SelectItem>
                        <SelectItem value="Otro">Otro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              />
              <Controller
                control={editPaymentForm.control}
                name="notes"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="edit-pay-notes">Notas (opcional)</FieldLabel>
                    <Textarea {...field} id="edit-pay-notes" rows={3} />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isEditingPayment}>
              {isEditingPayment ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
