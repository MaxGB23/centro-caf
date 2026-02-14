import { z } from "zod";
import type { Payment } from "@/core/db/generated/prisma/client";

export const paymentMethodEnum = z.enum(["Efectivo", "Otro"]);
export type PaymentMethod = z.infer<typeof paymentMethodEnum>;

export const createPaymentFormSchema = z.object({
  packageId: z.string().uuid(),
  amount: z.coerce
    .number()
    .int("El monto debe ser un número entero")
    .positive("El monto debe ser mayor a 0"),
  paymentDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
  method: paymentMethodEnum,
  notes: z.string().optional(),
});

export type CreatePaymentFormValues = z.input<typeof createPaymentFormSchema>;

/** Type for Server Action param (raw input) */
export type CreatePaymentActionInput = z.input<typeof createPaymentFormSchema>;
/** Type for validated data (internal use) */
export type CreatePaymentActionValues = z.infer<typeof createPaymentFormSchema>;


export const updatePaymentFormSchema = z.object({
  amount: z.coerce
    .number()
    .int("El monto debe ser un número entero")
    .positive("El monto debe ser mayor a 0"),
  paymentDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
  method: paymentMethodEnum,
  notes: z.string().optional(),
});

export type UpdatePaymentFormValues = z.input<typeof updatePaymentFormSchema>;

export const updatePaymentActionSchema = updatePaymentFormSchema.extend({
  paymentId: z.string().uuid(),
});

export type UpdatePaymentActionSchema = typeof updatePaymentActionSchema;

/** Type for Server Action param (raw input) */
export type UpdatePaymentActionInput = z.input<typeof updatePaymentActionSchema>;
/** Type for validated data (internal use) */
export type UpdatePaymentActionValues = z.infer<typeof updatePaymentActionSchema>;

export const deletePaymentActionSchema = z.object({
  paymentId: z.string().uuid(),
});

export type DeletePaymentActionValues = z.infer<typeof deletePaymentActionSchema>;

// --- DOMAIN TYPES ---

/**
 * Prisma Type for Payment
 * @description Type alias for the Prisma Payment entity.
 * Used in Server Actions return types and component props.
 */
export type PaymentPrisma = Payment;

