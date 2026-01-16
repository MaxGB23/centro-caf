"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { mapActionError } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

const deletePaymentSchema = z.object({
  paymentId: z.string().uuid(),
  clientId: z.string().uuid(), // Needed for revalidation
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deletePayment(data: z.infer<typeof deletePaymentSchema>): Promise<void> {
  await validateEditorOrAdmin();

  const result = deletePaymentSchema.safeParse(data);

  if (!result.success) {
    throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);
  }

  try {
    const payment = await prisma.payment.findUnique({
      where: { id: result.data.paymentId },
      select: { clientPackageId: true },
    });

    if (!payment) throw new Error(APP_ERROR_CODES.PAYMENT_NOT_FOUND);

    await prisma.payment.delete({
      where: { id: result.data.paymentId },
    });

    revalidatePath(`/dashboard/cliente/${result.data.clientId}`, "page");
  } catch (error) {
    throw mapActionError(error);
  }
}
