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
import { unstable_cache } from "next/cache";

export const getDashboardClientsBase = unstable_cache(
  async () => {
    const clients = await prisma.client.findMany({
      include: {
        packages: {
          where: {
            OR: [
              { status: "Activo" },
              { status: "Adeudo" }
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
            }
          },
          orderBy: { startDate: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return clients.map((client) => {
      // Select active package using shared utility
      const activePackage = selectActivePackage(client.packages);

      const sessionsUsed = activePackage
        ? calculateSessionsCompleted(activePackage.sessions)
        : 0;

      const totalSessions = activePackage
        ? getPackageSessionsTotal(activePackage.packageType)
        : 0;
      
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
        patologia: client.pathology,
        paqueteActivo: activePackage?.packageType ?? null,
        sesiones: formatSessionsString(
          activePackage?.packageType ?? "",
          activePackage?.sessions ?? []
        ),
        estatusCliente: client.status,
        estatusPaquete: estatusPaqueteUI,
        adeudo,
        siguienteSesion: nextSession?.sessionDate ?? null,
      };
    });
  },
  ["dashboard-clients"],
  {
    tags: ["dashboard-clients"],
    revalidate: 60, // 1 minute
  }
);
