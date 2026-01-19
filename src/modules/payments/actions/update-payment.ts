"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { handleActionError } from "@/core/errors/handle-action-error";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import { Payment } from "@/core/db/generated/prisma/client";
import { ActionResult } from "@/types";

const updatePaymentSchema = z.object({
  paymentId: z.string().uuid(),
  amount: z.coerce.number().min(1, "El monto debe ser mayor a 0"),
  paymentDate: z.coerce.date(),
  method: z.enum(["Efectivo", "Otro"]),
  notes: z.string().optional(),
  clientId: z.string().uuid(),
});

export async function updatePayment(
  data: z.infer<typeof updatePaymentSchema>
): Promise<ActionResult<Payment>> {
  await validateEditorOrAdmin();

  const result = updatePaymentSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { paymentId, amount, paymentDate, method, notes, clientId } = result.data;

    const payment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        amount,
        paymentDate,
        type: method,
        notes,
      },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`);

    return { success: true, data: payment };
  } catch (error) {
    return handleActionError(error);
  }
}
