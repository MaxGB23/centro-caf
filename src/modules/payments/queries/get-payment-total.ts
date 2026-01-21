import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

/**
 * Get the total amount paid for a package.
 * Returns only the sum without fetching individual payment records.
 */
export async function getPaymentTotal(packageId: string): Promise<number> {
  await validateSession();
  const result = await prisma.payment.aggregate({
    where: { clientPackageId: packageId },
    _sum: {
      amount: true,
    },
  });

  return result._sum.amount ?? 0;
}
