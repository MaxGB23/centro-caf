import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  selectActivePackage,
  calculateClientTotalDebt,
  getNextPendingSession,
} from "@/shared/utils/package-utils";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

/**
 * Fetch clients for dashboard display.
 * Fetches base data and all packages to calculate true total debt.
 */
interface GetDashboardClientsOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
}

export const getDashboardClientsBase = async (
  options: GetDashboardClientsOptions = {},
) => {
  await validateSession();
  const { page = 1, pageSize = 6, search, status } = options;

  const where: any = {};

  if (search) {
    where.name = { contains: search, mode: "insensitive" };
  }

  if (status && status !== "all") {
    where.status = status;
  }

  const skip = (page - 1) * pageSize;

  const [totalCount, clients, packageDefinitions] = await Promise.all([
    prisma.client.count({ where }),
    prisma.client.findMany({
      where,
      include: {
        packages: {
          include: {
            sessions: {
              where: { status: "Pendiente" },
              orderBy: { sessionDate: "asc" },
              take: 1,
            },
            payments: {
              select: { amount: true },
            },
            _count: {
              select: {
                sessions: {
                  where: { status: "Asistida" },
                },
              },
            },
          },
          orderBy: { startDate: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
      take: pageSize,
      skip,
    }),
    getCachedPackageDefinitions(),
  ]);

  // Create a map for quick access
  const packageMap = new Map(packageDefinitions.map((def) => [def.id, def]));

  const mappedClients = clients.map((client) => {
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
        estatusPaqueteUI = "Activo";
      }
    }

    // Get session total from dynamic definitions
    let totalSessions = 0;
    if (activePackage) {
      const def = packageMap.get(activePackage.packageType);
      totalSessions = def ? def.sessions : 0; // Fallback to 0 or handle error if package not found

      // If package not found in DB (e.g. old code that was deleted), fallback to legacy logic or just show what we have?
      // Since getCachedPackageDefinitions falls back to legacy constants, this is safe.
    }

    return {
      id: client.id,
      name: client.name,
      age: client.age,
      pathology: client.pathology,
      // Return package name instead of ID for better UX
      // Fallback to ID if definition not found (legacy packages)
      activePackage: activePackage
        ? (packageMap.get(activePackage.packageType)?.name ?? activePackage.packageType)
        : null,
      sessionsDisplay: activePackage
        ? `${activePackage._count.sessions} / ${totalSessions}`
        : "0 / 0",
      clientStatus: client.status,
      packageStatus: estatusPaqueteUI,
      totalDebt,
      nextSession: nextSession?.sessionDate ?? null,
    };
  });

  return {
    data: mappedClients,
    totalCount,
    pageCount: Math.ceil(totalCount / pageSize),
  };
};
