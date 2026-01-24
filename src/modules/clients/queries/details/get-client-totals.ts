import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

/**
 * Obtiene los totales agregados para un cliente específico.
 * Se usa para mostrar estadísticas completas independientemente de la paginación.
 */
export async function getClientTotals(clientId: string) {
  await validateSession();

  const [paymentsTotal, sessionsTotal, packagesTotal] = await Promise.all([
    // Total de ganancias (suma de todos los pagos)
    prisma.payment.aggregate({
      where: {
        clientPackage: {
          clientId,
        },
      },
      _sum: {
        amount: true,
      },
    }),

    // Total de sesiones
    prisma.sessionRecord.count({
      where: {
        clientPackage: {
          clientId,
        },
      },
    }),

    // Total de paquetes
    prisma.clientPackage.count({
      where: {
        clientId,
      },
    }),
  ]);

  return {
    totalEarnings: paymentsTotal._sum.amount ?? 0,
    totalSessions: sessionsTotal,
    totalPackages: packagesTotal,
  };
}
