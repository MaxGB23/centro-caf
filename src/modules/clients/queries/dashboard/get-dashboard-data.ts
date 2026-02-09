import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  getCDMXDailyRange,
  getCDMXMonthRange,
} from "@/shared/utils/date-helpers";
import {
  selectActivePackage,
  calculateClientTotalDebt,
  getNextPendingSession,
  calculateSessionsCompleted,
} from "@/shared/utils/package-utils";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

/**
 * Fetch all clients with their packages for the dashboard.
 * This query includes nested relations for backward compatibility.
 *
 * Note: This query fetches all data at once. For better performance,
 * consider using getClientsBase() + separate queries for active packages.
 */
export async function getDashboardClients() {
  await validateSession();

  const [clients, packageDefinitions] = await Promise.all([
    prisma.client.findMany({
      include: {
        packages: {
          include: {
            sessions: {
              orderBy: { sessionDate: "asc" },
            },
            payments: true,
          },
          orderBy: { startDate: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    getCachedPackageDefinitions(),
  ]);

  // Create lookup map for packages
  const packageMap = new Map(packageDefinitions.map((def) => [def.id, def]));

  return clients.map((client) => {
    // Select active package using shared utility
    const activePackage = selectActivePackage(client.packages);

    // Calculate total debt across ALL packages using centralized utility
    const totalDebt = calculateClientTotalDebt(client.packages);

    const nextSession = activePackage
      ? getNextPendingSession(activePackage.sessions)
      : undefined;

    // Calculate UI status based on business logic
    let estatusPaqueteUI: "Activo" | "Terminado" | null = null;

    if (activePackage) {
      if (activePackage.status === "Terminado") {
        estatusPaqueteUI = "Terminado";
      } else {
        // Everything else is considered "Activo"
        estatusPaqueteUI = "Activo";
      }
    }

    // Dynamic sessions calculation
    let totalSessions = 0;
    let sessionsDisplay = "0 / 0";

    if (activePackage) {
      const def = packageMap.get(activePackage.packageType);
      totalSessions = def ? def.sessions : 0;
      const completed = calculateSessionsCompleted(activePackage.sessions);
      sessionsDisplay = `${completed} / ${totalSessions}`;
    }

    return {
      id: client.id,
      name: client.name,
      age: client.age,
      pathology: client.pathology,
      activePackage: activePackage?.packageType ?? null,
      sessionsDisplay,
      clientStatus: client.status,
      packageStatus: estatusPaqueteUI,
      totalDebt,
      nextSession: nextSession?.sessionDate ?? null,
    };
  });
}

export const getDashboardStats = async () => {
  await validateSession();

  const { start: todayStart, end: todayEnd } = getCDMXDailyRange();
  // Ensure "Start of Month" follows CDMX logic
  const { start: startOfMonth, end: endOfMonth } = getCDMXMonthRange();

  const [
    monthlyEarnings,
    todaySessions,
    activeClientsCount,
    totalClientsCount,
  ] = await Promise.all([
    prisma.payment.aggregate({
      where: {
        paymentDate: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      _sum: {
        amount: true,
      },
    }),
    prisma.sessionRecord.count({
      where: {
        sessionDate: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    }),
    // Active Clients = Clients with status "Activo" in DB
    // NOT based on session activity (that is for analytics)
    prisma.client.count({
      where: {
        status: "Activo",
      },
    }),
    prisma.client.count(),
  ]);

  return {
    activeClients: activeClientsCount,
    totalClients: totalClientsCount,
    monthlyEarnings: monthlyEarnings._sum.amount ?? 0,
    todaySessions,
  };
};
