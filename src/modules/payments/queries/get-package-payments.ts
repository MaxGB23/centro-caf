import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

/**
 * Fetch payments for a specific package.
 * Supports pagination for scalability.
 */
export async function getPackagePayments(
  packageId: string,
  options?: {
    limit?: number;
    offset?: number;
  },
) {
  await validateSession();
  const payments = await prisma.payment.findMany({
    where: { clientPackageId: packageId },
    select: {
      id: true,
      amount: true,
      type: true,
      paymentDate: true,
      notes: true,
    },
    orderBy: {
      paymentDate: "desc",
    },
    take: options?.limit,
    skip: options?.offset,
  });

  return payments.map((p) => ({
    id: p.id,
    date: p.paymentDate,
    amount: p.amount,
    method: p.type,
    notes: p.notes,
  }));
}
