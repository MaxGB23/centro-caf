"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { handleActionError } from "@/core/errors/handle-action-error";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import { ActionResult } from "@/types";

const deletePaymentSchema = z.object({
  paymentId: z.string().uuid(),
  clientId: z.string().uuid(), // Needed for revalidation
});

export async function deletePayment(
  data: z.infer<typeof deletePaymentSchema>
): Promise<ActionResult<void>> {
  await validateEditorOrAdmin();

  const result = deletePaymentSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const payment = await prisma.payment.findUnique({
      where: { id: result.data.paymentId },
      select: { clientPackageId: true },
    });

    if (!payment) {
      return {
        success: false,
        code: APP_ERROR_CODES.PAYMENT_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PAYMENT_NOT_FOUND),
      };
    }

    await prisma.payment.delete({
      where: { id: result.data.paymentId },
    });

    revalidatePath(`/dashboard/cliente/${result.data.clientId}`, "page");

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
