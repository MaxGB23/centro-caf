import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { calculateTotalPaid } from "@/shared/utils/package-utils";

/**
 * Fetch payment summary for a package.
 * Returns total paid and payment count without fetching individual payment records.
 */
export async function getPackagePaymentsSummary(packageId: string) {
  await validateSession();
  const payments = await prisma.payment.findMany({
    where: { clientPackageId: packageId },
    select: {
      amount: true,
    },
  });

  return {
    totalPaid: calculateTotalPaid(payments),
    paymentCount: payments.length,
  };
}
