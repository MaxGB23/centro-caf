/**
 * Fetch client summary data for the summary card.
 * Returns total debt across all packages and active package summary.
 */
import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  calculatePackageDebt,
  selectActivePackage,
  calculateClientTotalDebt,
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

  // Calculate total debt across all packages using centralized utility
  const totalDebt = calculateClientTotalDebt(packages);

  // Get active package
  const activePackage = selectActivePackage(packages);

  return {
    totalDebt,
    activePackageId: activePackage?.id ?? null,
  };
}
