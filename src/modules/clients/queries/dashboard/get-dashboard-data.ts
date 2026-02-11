import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { SessionStatus } from "@/core/db/generated/prisma";
import {
  getCDMXDailyRange,
  getCDMXMonthRange,
} from "@/shared/utils/date-helpers";

export const getDashboardStats = async () => {
  await validateSession();

  const { start: todayStart, end: todayEnd } = getCDMXDailyRange();
  // Ensure "Start of Month" follows CDMX logic
  const { start: startOfMonth, end: endOfMonth } = getCDMXMonthRange();

  const [
    monthlyEarnings,
    todayPending,
    todayAttended,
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
        status: SessionStatus.Pendiente,
      },
    }),
    prisma.sessionRecord.count({
      where: {
        sessionDate: {
          gte: todayStart,
          lte: todayEnd,
        },
        status: SessionStatus.Asistida,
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
    todaySessions: todayPending + todayAttended,
    todayPending,
    todayAttended,
  };
};
