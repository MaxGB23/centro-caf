/**
 * Fetch client summary data for the summary card.
 * Returns total debt across all packages and active package summary.
 */
import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  calculatePackageDebt,
  selectActivePackage,
} from "@/shared/utils/package-utils";

/**
 * Fetch client summary data for the summary card.
 * Returns total debt across all packages and active package summary.
 */
export async function getClientSummary(clientId: string) {
  await validateSession();
  const packages = await prisma.clientPackage.findMany({
    where: { clientId },
    include: {
      payments: {
        select: {
          amount: true,
        },
      },
    },
    orderBy: {
      startDate: "desc",
    },
  });

  if (packages.length === 0) {
    return {
      totalDebt: 0,
      activePackageId: null,
    };
  }

  // Calculate total debt across all packages
  const totalDebt = packages.reduce((sum, pkg) => {
    const debt = calculatePackageDebt(pkg.totalPrice, pkg.payments);
    return sum + debt;
  }, 0);

  // Get active package
  const activePackage = selectActivePackage(packages);

  return {
    totalDebt,
    activePackageId: activePackage?.id ?? null,
  };
}
