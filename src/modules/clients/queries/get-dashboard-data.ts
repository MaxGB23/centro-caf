import prisma from "@/core/db/prisma";
import {
  selectActivePackage,
  calculateSessionsCompleted,
  getPackageSessionsTotal,
  calculateTotalPaid,
  formatSessionsString,
} from "@/shared/utils/package-utils";
import { getCDMXDailyRange, getCDMXMonthRange } from "@/shared/utils/date-helpers";

/**
 * Fetch all clients with their packages for the dashboard.
 * This query includes nested relations for backward compatibility.
 * 
 * Note: This query fetches all data at once. For better performance,
 * consider using getClientsBase() + separate queries for active packages.
 */
export async function getDashboardClients() {
  const clients = await prisma.client.findMany({
    include: {
      packages: {
        include: {
          sessions: true,
          payments: true,
        },
        orderBy: { startDate: "desc" },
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
}


export const getDashboardStats = async () => {
  const { start: todayStart, end: todayEnd } = getCDMXDailyRange();
  // Ensure "Start of Month" follows CDMX logic
  const { start: startOfMonth } = getCDMXMonthRange();
  // console.log("start",startOfMonth, "today", todayStart, "end", todayEnd);
  const [monthlyEarnings, todaySessions] = await Promise.all([
    // Consolidated client counts: 1 query instead of 2

    prisma.payment.aggregate({
      where: {
        paymentDate: {
          gte: startOfMonth,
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
  ]);

  // Determine "Active Clients" based on strict rule: At least 1 session in the current month (CDMX range)
  const activeClientsCount = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(DISTINCT cp."clientId") as count
    FROM "session_records" s
    JOIN "client_packages" cp ON s."clientPackageId" = cp.id
    WHERE s."sessionDate" >= ${startOfMonth}
      -- "Active in a period" -> usually means "Active This Month". 
      -- If I use startOfMonth, I capture anyone who had a session since the 1st.
      AND s."sessionDate" IS NOT NULL
  `;

  // Get total clients separately
  const totalClientsCount = await prisma.client.count();

  return {
    activeClients: Number(activeClientsCount[0].count),
    totalClients: totalClientsCount,
    monthlyEarnings: monthlyEarnings._sum.amount ?? 0,
    todaySessions,
  };
};