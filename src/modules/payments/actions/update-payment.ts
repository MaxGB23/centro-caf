"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import type { Payment } from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import { parseDateOnly } from "@/shared/utils/date-helpers";
import type { ActionResult } from "@/types";
import { updatePaymentActionSchema, type UpdatePaymentActionValues } from "../schemas";

export async function updatePayment(
  data: UpdatePaymentActionValues,
): Promise<ActionResult<Payment>> {
  await validateEditorOrAdmin();

  const result = updatePaymentActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { paymentId, amount, paymentDate, method, notes, clientId } =
      result.data;

    const payment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        amount,
        paymentDate: parseDateOnly(paymentDate), // ✅ Helper usage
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
