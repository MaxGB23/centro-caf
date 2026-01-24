/**
 * Fetch client detail with all packages, sessions, and payments.
 * This query is kept for backward compatibility.
 *
 * For new code, prefer using:
 * - getClientInfoData(id) for client data & summary
 * - getClientSummary(id) for summary card
 * - getClientPackages(id) for packages list
 */
import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  calculatePackageDebt,
  calculateSessionsCompleted,
  calculateTotalPaid,
  getPackageSessionsTotal,
  selectActivePackage,
} from "@/shared/utils/package-utils";

/**
 * Fetch client detail with all packages, sessions, and payments.
 * This query is kept for backward compatibility.
 *
 * For new code, prefer using:
 * - getClientInfoData(id) for client data & summary
 * - getClientSummary(id) for summary card
 * - getClientPackages(id) for packages list
 */
export async function getClientDetail(clientId: string) {
  await validateSession();
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      packages: {
        include: {
          sessions: true,
          payments: true,
        },
        orderBy: {
          startDate: "desc",
        },
      },
    },
  });

  if (!client) return null;

  // Select active package using shared utility
  const activePackage = selectActivePackage(client.packages);

  const totalSessions = activePackage
    ? getPackageSessionsTotal(activePackage.packageType)
    : 0;

  const completedSessions = activePackage
    ? calculateSessionsCompleted(activePackage.sessions)
    : 0;

  // Debt for active/current package
  const activePackageDebt = activePackage
    ? calculatePackageDebt(activePackage.totalPrice, activePackage.payments)
    : 0;

  // TOTAL debt for the client (sum of all packages)
  const totalDebt = client.packages.reduce((sum, pkg) => {
    const debt = calculatePackageDebt(pkg.totalPrice, pkg.payments);
    return sum + debt;
  }, 0);

  return {
    id: client.id,
    name: client.name,
    age: client.age,
    email: client.email,
    phone: client.phone,
    patologia: client.pathology,
    notes: client.notes,
    status: client.status,

    totalDebt: totalDebt,

    activePackage: activePackage
      ? {
          id: activePackage.id,
          type: activePackage.packageType,
          sessionsRemaining: totalSessions - completedSessions,
          sessionsTotal: totalSessions,
          currentDebt: activePackageDebt,
        }
      : null,
  };
}
