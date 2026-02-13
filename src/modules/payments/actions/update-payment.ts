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
import { updatePaymentActionSchema, type UpdatePaymentActionInput } from "../schemas";

export async function updatePayment(input: UpdatePaymentActionInput): Promise<ActionResult<Payment>> {
  const result = updatePaymentActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { paymentId, amount, paymentDate, method, notes } = result.data;

    const existingPayment = await prisma.payment.findUnique({
      where: { id: paymentId },
      select: {
        id: true,
        clientPackage: {
          select: { clientId: true },
        },
      },
    });

    if (!existingPayment) {
      return {
        success: false,
        code: APP_ERROR_CODES.PAYMENT_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PAYMENT_NOT_FOUND),
      };
    }

    const realClientId = existingPayment.clientPackage.clientId;

    const payment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        amount,
        paymentDate: parseDateOnly(paymentDate),
        type: method,
        notes,
      },
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`, "page");

    return { success: true, data: payment };
  } catch (error) {
    return handleActionError(error);
  }
}
