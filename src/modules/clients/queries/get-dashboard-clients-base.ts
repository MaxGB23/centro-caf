import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  selectActivePackage,
  calculateSessionsCompleted,
  getPackageSessionsTotal,
  calculateTotalPaid,
  formatSessionsString,
} from "@/shared/utils/package-utils";

/**
 * Fetch clients with ONLY their active package for dashboard display.
 * This query respects fetching boundaries by only bringing data visible in the dashboard table.
 * 
 * Fetches:
 * - Client base data
 * - Active package only (not historical packages)
 * - Next pending session (for "siguiente sesión" column)
 * - Payments (only for active package debt calculation)
 * 
 * Does NOT fetch:
 * - Historical packages
 * - All sessions (only pending ones for next session)
 * - Payments from non-active packages
 */
interface GetDashboardClientsOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
}

export const getDashboardClientsBase = async (
  options: GetDashboardClientsOptions = {}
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

  // Calculate pagination
  const skip = (page - 1) * pageSize;

  const [totalCount, clients] = await Promise.all([
    prisma.client.count({ where }),
    prisma.client.findMany({
      where,
      include: {
        packages: {
          where: {
            OR: [
              { status: "Activo" },
            ]
          },
          include: {
            sessions: {
              where: {
                status: "Pendiente"
              },
              orderBy: {
                sessionDate: "asc"
              },
              take: 1,
            },
            payments: {
              select: {
                amount: true,
              }
            },
            _count: {
              select: {
                sessions: {
                  where: { status: "Asistida" }
                }
              }
            }
          },
          orderBy: { startDate: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
      take: pageSize,
      skip,
    }),
  ]);

  const mappedClients = clients.map((client) => {
    // Select active package using shared utility
    const activePackage = selectActivePackage(client.packages);

    /* const sessionsUsed = activePackage
      ? calculateSessionsCompleted(activePackage.sessions)
      : 0;

    const totalSessions = activePackage
      ? getPackageSessionsTotal(activePackage.packageType)
      : 0; */

    const paid = activePackage
      ? calculateTotalPaid(activePackage.payments)
      : 0;

    const adeudo = activePackage ? activePackage.totalPrice - paid : 0;

    const nextSession = activePackage?.sessions.find(
      (s) => s.status === "Pendiente"
    );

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

    return {
      id: client.id,
      nombre: client.name,
      edad: client.age,
      pathology: client.pathology,
      paqueteActivo: activePackage?.packageType ?? null,
      sesiones: activePackage
        ? `${activePackage._count.sessions} / ${getPackageSessionsTotal(activePackage.packageType)}`
        : "0 / 0",
      estatusCliente: client.status,
      estatusPaquete: estatusPaqueteUI,
      adeudo,
      siguienteSesion: nextSession?.sessionDate ?? null,
    };
  });

  return {
    data: mappedClients,
    totalCount,
    pageCount: Math.ceil(totalCount / pageSize),
  };
};
