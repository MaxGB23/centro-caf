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

const createPaymentSchema = z.object({
  packageId: z.string().uuid(),
  amount: z.coerce.number().min(1, "El monto debe ser mayor a 0"),
  paymentDate: z.coerce.date(),
  method: z.enum(["Efectivo", "Otro"]),
  notes: z.string().optional(),
});

export async function createPayment(
  data: z.infer<typeof createPaymentSchema>
): Promise<ActionResult<Payment>> {
  await validateEditorOrAdmin();

  const result = createPaymentSchema.safeParse(data);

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
        paymentDate,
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
