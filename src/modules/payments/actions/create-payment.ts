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
import { createPaymentFormSchema, type CreatePaymentActionValues } from "../schemas";

export async function createPayment(
  data: CreatePaymentActionValues,
): Promise<ActionResult<Payment>> {
  await validateEditorOrAdmin();

  const result = createPaymentFormSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { packageId, amount, paymentDate, method, notes } = result.data;

    const payment = await prisma.payment.create({
      data: {
        clientPackageId: packageId,
        amount,
        paymentDate: parseDateOnly(paymentDate), // ✅ Helper usage
        type: method,
        notes,
      },
    });

    // We need to fetch the client ID to revalidate the path
    const clientPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: { clientId: true },
    });

    if (!clientPackage) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }

    revalidatePath(`/dashboard/cliente/${clientPackage.clientId}`);

    return { success: true, data: payment };
  } catch (error) {
    return handleActionError(error);
  }
}
