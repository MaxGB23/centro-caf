"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";

const deletePaymentSchema = z.object({
  paymentId: z.string().uuid(),
  clientId: z.string().uuid(), // Needed for revalidation
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deletePayment(data: z.infer<typeof deletePaymentSchema>) {
  await validateEditorOrAdmin();

  const result = deletePaymentSchema.safeParse(data);

  if (!result.success) {
    throw new Error("Datos inválidos");
  }

  try {
    const payment = await prisma.payment.findUnique({
      where: { id: result.data.paymentId },
      select: { clientPackageId: true },
    });

    if (!payment) throw new Error("Pago no encontrado");

    await prisma.payment.delete({
      where: { id: result.data.paymentId },
    });

    revalidatePath(`/dashboard/cliente/${result.data.clientId}`, "page");
  } catch (error) {
    console.error("Error deleting payment:", error);
    throw new Error("Error al eliminar el pago");
  }
}
