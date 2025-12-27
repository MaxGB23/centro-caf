import prisma from "@/core/db/prisma";
import {
  getPackageSessionsTotal,
  calculateTotalPaid,
  calculateSessionsCompleted,
} from "@/shared/utils/package-utils";

/**
 * Fetch client packages with sessions and payments included.
 * This query is kept for backward compatibility with existing components.
 * For new code, prefer using getClientPackagesBase + separate summary queries.
 */
import { unstable_cache } from "next/cache";

export const getClientPackages = async (clientId: string) => {
  return unstable_cache(
    async () => {
      const packages = await prisma.clientPackage.findMany({
        where: { clientId },
        include: {
          sessions: true,
          payments: true,
        },
        orderBy: {
          startDate: "desc",
        },
      });

      return packages.map(pkg => {
        const paid = calculateTotalPaid(pkg.payments);
        const completed = calculateSessionsCompleted(pkg.sessions);
        const totalSessions = getPackageSessionsTotal(pkg.packageType);

        return {
          id: pkg.id,
          type: pkg.packageType,
          cost: pkg.totalPrice,
          paid,
          debt: pkg.totalPrice - paid,
          sessionsCompleted: completed,
          sessionsTotal: totalSessions,
          startDate: pkg.startDate,
          status: pkg.status,
        };
      });
    },
    ["client-packages", clientId],
    {
      tags: [`client-${clientId}`, `client-packages-${clientId}`],
    }
  )();
};
