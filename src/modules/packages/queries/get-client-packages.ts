import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  calculateSessionsCompleted,
  calculateTotalPaid,
  calculateUsedSlots,
} from "@/shared/utils/package-utils";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

/**
 * Fetch client packages with sessions and payments included.
 * This query is kept for backward compatibility with existing components.
 * For new code, prefer using getClientPackagesBase + separate summary queries.
 */
export const getClientPackages = async (clientId: string) => {
  await validateSession();

  const [packages, packageDefinitions] = await Promise.all([
    prisma.clientPackage.findMany({
      where: { clientId },
      include: {
        sessions: true,
        payments: true,
      },
      orderBy: {
        startDate: "desc",
      },
    }),
    getCachedPackageDefinitions(),
  ]);

  const packageMap = new Map(packageDefinitions.map((def) => [def.id, def]));

  return packages.map((pkg) => {
    const paid = calculateTotalPaid(pkg.payments);
    const completed = calculateSessionsCompleted(pkg.sessions);
    const used = calculateUsedSlots(pkg.sessions);

    const def = packageMap.get(pkg.packageType);
    const totalSessions = def ? def.sessions : 0;

    return {
      id: pkg.id,
      type: pkg.packageType,
      cost: pkg.totalPrice,
      paid,
      debt: pkg.totalPrice - paid,
      sessionsCompleted: completed,
      sessionsUsed: used,
      sessionsTotal: totalSessions,
      startDate: pkg.startDate,
      status: pkg.status,
    };
  });
};
