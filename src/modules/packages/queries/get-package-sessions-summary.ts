import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  calculateSessionsCompleted,
  getPackageSessionsTotal,
} from "@/shared/utils/package-utils";

/**
 * Fetch session summary for a package.
 * Returns session counts without fetching individual session records.
 */
export async function getPackageSessionsSummary(packageId: string) {
  await validateSession();
  const packageData = await prisma.clientPackage.findUnique({
    where: { id: packageId },
    select: {
      packageType: true,
      sessions: {
        select: {
          status: true,
        },
      },
    },
  });

  if (!packageData) {
    return {
      completedCount: 0,
      totalCount: 0,
    };
  }

  return {
    completedCount: calculateSessionsCompleted(packageData.sessions),
    totalCount: getPackageSessionsTotal(packageData.packageType),
  };
}
