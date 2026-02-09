import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  calculateSessionsCompleted,
} from "@/shared/utils/package-utils";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

/**
 * Fetch session summary for a package.
 * Returns session counts without fetching individual session records.
 */
export async function getPackageSessionsSummary(packageId: string) {
  await validateSession();

  const [packageData, packageDefinitions] = await Promise.all([
    prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: {
        packageType: true,
        sessions: {
          select: {
            status: true,
          },
        },
      },
    }),
    getCachedPackageDefinitions(),
  ]);

  if (!packageData) {
    return {
      completedCount: 0,
      totalCount: 0,
    };
  }

  const def = packageDefinitions.find(d => d.id === packageData.packageType);
  const totalCount = def ? def.sessions : 0;

  return {
    completedCount: calculateSessionsCompleted(packageData.sessions),
    totalCount,
  };
}
