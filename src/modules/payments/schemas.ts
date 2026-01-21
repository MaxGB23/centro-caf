import { z } from "zod"

export const paymentMethodEnum = z.enum(["Efectivo", "Otro"])

export const createPaymentFormSchema = z.object({
  packageId: z.string().uuid(),
  amount: z.coerce.number().min(1, "El monto debe ser mayor a 0"),
  paymentDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
  method: paymentMethodEnum,
  notes: z.string().optional(),
})

export type CreatePaymentFormValues = z.input<typeof createPaymentFormSchema>

export const updatePaymentFormSchema = z.object({
  amount: z.coerce.number().min(1, "El monto debe ser mayor a 0"),
  paymentDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
  method: paymentMethodEnum,
  notes: z.string().optional(),
})

export type UpdatePaymentFormValues = z.input<typeof updatePaymentFormSchema>
