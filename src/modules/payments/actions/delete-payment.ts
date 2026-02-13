"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";

import { deletePaymentActionSchema, type DeletePaymentActionValues } from "../schemas";

export async function deletePayment(input: DeletePaymentActionValues): Promise<ActionResult<void>> {
  const result = deletePaymentActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const existingPayment = await prisma.payment.findUnique({
      where: { id: result.data.paymentId },
      select: {
        clientPackageId: true,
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

    await prisma.payment.delete({
      where: { id: result.data.paymentId },
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`, "page");

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
