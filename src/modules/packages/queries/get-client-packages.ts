import prisma from "@/core/db/prisma";

const packageSessionsMap: Record<string, number> = {
  "S1": 1,
  "S5": 5,
  "S10": 10,
  "S15": 15,
  "S20": 20,
}; 

export async function getClientPackages(clientId: string) {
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
    const paid = pkg.payments.reduce((sum, p) => sum + p.amount, 0);
    const completed = pkg.sessions.filter(
      s => s.status === "Asistida"
    ).length;
    
    const totalSessions = packageSessionsMap[pkg.packageType] || 0;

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
}
