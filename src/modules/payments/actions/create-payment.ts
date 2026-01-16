"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { mapActionError } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

const createPaymentSchema = z.object({
  packageId: z.string().uuid(),
  amount: z.coerce.number().min(1, "El monto debe ser mayor a 0"),
  paymentDate: z.coerce.date(),
  method: z.enum(["Efectivo", "Otro"]), // Assuming PaymentType enum based on schema
  notes: z.string().optional(),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

import { Payment } from "@/core/db/generated/prisma/client";

export async function createPayment(data: z.infer<typeof createPaymentSchema>): Promise<Payment> {
  await validateEditorOrAdmin();

  const result = createPaymentSchema.safeParse(data);

  if (!result.success) {
    throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);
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
      throw new Error(APP_ERROR_CODES.PACKAGE_NOT_FOUND);
    }

    revalidatePath(`/dashboard/cliente/${clientPackage.clientId}`);

    return payment;
  } catch (error) {
    throw mapActionError(error);
  }
}
