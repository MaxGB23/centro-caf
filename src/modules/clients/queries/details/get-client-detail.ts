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
  selectActivePackage,
  calculateClientTotalDebt,
} from "@/shared/utils/package-utils";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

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

  const [client, packageDefinitions] = await Promise.all([
    prisma.client.findUnique({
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
    }),
    getCachedPackageDefinitions(),
  ]);

  if (!client) return null;

  // Create lookup map
  const packageMap = new Map(packageDefinitions.map((def) => [def.id, def]));

  // Select active package using shared utility
  const activePackage = selectActivePackage(client.packages);

  let totalSessions = 0;
  if (activePackage) {
    const def = packageMap.get(activePackage.packageType);
    totalSessions = def ? def.sessions : 0;
  }

  const completedSessions = activePackage
    ? calculateSessionsCompleted(activePackage.sessions)
    : 0;

  // Debt for active/current package
  const activePackageDebt = activePackage
    ? calculatePackageDebt(activePackage.totalPrice, activePackage.payments)
    : 0;

  // TOTAL debt for the client (sum of all packages) using centralized utility
  const totalDebt = calculateClientTotalDebt(client.packages);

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
