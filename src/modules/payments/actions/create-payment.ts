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
import { createPaymentFormSchema, type CreatePaymentActionInput } from "../schemas";

export async function createPayment(input: CreatePaymentActionInput): Promise<ActionResult<Payment>> {
  const result = createPaymentFormSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { packageId, amount, paymentDate, method, notes } = result.data;

    const parentPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: { clientId: true },
    });

    if (!parentPackage) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }

    const realClientId = parentPackage.clientId;

    const payment = await prisma.payment.create({
      data: {
        clientPackageId: packageId,
        amount,
        paymentDate: parseDateOnly(paymentDate),
        type: method,
        notes,
      },
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`);

    return { success: true, data: payment };
  } catch (error) {
    return handleActionError(error);
  }
}
