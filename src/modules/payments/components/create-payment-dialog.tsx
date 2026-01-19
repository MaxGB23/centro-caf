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
import { Textarea } from "@/core/ui/textarea"

import { createPayment } from "@/modules/payments/actions/create-payment"
import { getLocalDateInputValue, parseDateOnly } from "@/shared/utils/date-helpers"

interface CreatePaymentDialogProps {
  packageId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const createPaymentSchema = z.object({
  amount: z.coerce.number().min(1, "El monto es requerido"),
  paymentDate: z.string().refine((date) => !isNaN(Date.parse(date)), { message: "Fecha inválida" }),
  method: z.enum(["Efectivo", "Otro"]),
  notes: z.string().optional(),
})

type PaymentFormValues = z.input<typeof createPaymentSchema>

export function CreatePaymentDialog({ packageId, open, onOpenChange }: CreatePaymentDialogProps) {
  const [isPending, startTransition] = useTransition()

  const paymentForm = useForm<PaymentFormValues>({
    resolver: zodResolver(createPaymentSchema),
    defaultValues: {
      amount: 0,
      paymentDate: getLocalDateInputValue(),
      method: "Efectivo",
      notes: "",
    },
  })

  function onSubmitPayment(data: PaymentFormValues) {
    if (!packageId) {
      toast.error("Error interno: Paquete relacionado no encontrado. Vuelve a intentarlo")
      return
    }

    startTransition(async () => {
      const { amount, paymentDate, method, notes } = data

      const result = await createPayment({
        packageId,
        amount: Number(amount),
        paymentDate: parseDateOnly(paymentDate),
        method: method as "Efectivo" | "Otro",
        notes,
      })

      if (!result.success) {
        toast.error(result.error)
        return
      }

      toast.success("Pago registrado correctamente")
      paymentForm.reset()
      onOpenChange(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent scrollable>
        <form onSubmit={paymentForm.handleSubmit(onSubmitPayment)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Agregar pago</DialogTitle>
            <DialogDescription>Registrar un nuevo pago para el cliente</DialogDescription>
          </DialogHeader>
          <fieldset disabled={isPending} className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <FieldGroup>
              <Controller
                control={paymentForm.control}
                name="amount"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="pay-amount">Monto</FieldLabel>
                    <Input
                      {...field}
                      id="pay-amount"
                      type="number"
                      value={(field.value as number | string) ?? ""}
                      onChange={e => field.onChange(e.target.value)}
                    />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                control={paymentForm.control}
                name="paymentDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="pay-date">Fecha</FieldLabel>
                    <Input {...field} id="pay-date" type="date" />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                control={paymentForm.control}
                name="method"
                render={({ field }) => (
                  <div className="grid gap-2">
                    <Label htmlFor="pay-method">Método</Label>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger id="pay-method">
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
                control={paymentForm.control}
                name="notes"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="pay-notes">Notas (opcional)</FieldLabel>
                    <Textarea {...field} id="pay-notes" rows={3} />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </fieldset>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Guardando..." : "Guardar pago"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
