import prisma from "@/lib/prisma";

const packageSessionsMap: Record<string, number> = {
  "S1": 1,
  "S5": 5,
  "S10": 10,
  "S15": 15,
  "S20": 20,
};

export async function getClientDetail(clientId: string) {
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

  // Priorizar el paquete con estatus "Activo", de lo contrario tomar el más reciente
  const activePackage = client.packages.find(pkg => pkg.status === "Activo") 
    ?? client.packages[0] 
    ?? null;

  const totalSessions = activePackage ? (packageSessionsMap[activePackage.packageType] || 0) : 0;

  const completedSessions =
    activePackage?.sessions.filter(s => s.status === "Asistida").length ?? 0;

  // Adeudo del paquete activo/actual
  const activePackagePaid = activePackage?.payments.reduce((sum, p) => sum + p.amount, 0) ?? 0;
  const activePackageDebt = activePackage ? activePackage.totalPrice - activePackagePaid : 0;

  // Adeudo TOTAL del cliente (suma de todos sus paquetes)
  const totalDebt = client.packages.reduce((sum, pkg) => {
    const paid = pkg.payments.reduce((pSum, p) => pSum + p.amount, 0);
    return sum + (pkg.totalPrice - paid);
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

export async function getClientPayments(clientId: string) {
  const payments = await prisma.payment.findMany({
    where: {
      clientPackage: {
        clientId,
      },
    },
    include: {
      clientPackage: {
        select: {
          id: true,
          packageType: true,
        },
      },
    },
    orderBy: {
      paymentDate: "desc",
    },
  });

  return payments.map(p => ({
    id: p.id,
    date: p.paymentDate,
    amount: p.amount,
    method: p.type,
    packageId: p.clientPackage.id,
    packageType: p.clientPackage.packageType,
    notes: p.notes,
  }));
}

export async function getClientSessions(clientId: string) {
  const sessions = await prisma.sessionRecord.findMany({
    where: {
      clientPackage: {
        clientId,
      },
    },
    include: {
      clientPackage: {
        select: {
          id: true,
          packageType: true,
        },
      },
    },
    orderBy: {
      sessionNumber: "desc",
    },
  });

  return sessions.map(s => ({
    id: s.id,
    sessionNumber: s.sessionNumber,
    date: s.sessionDate,
    packageId: s.clientPackage.id,
    packageType: s.clientPackage.packageType,
    status: s.status,
  }));
}

export async function getNextSession(clientId: string) {
  return prisma.sessionRecord.findFirst({
    where: {
      clientPackage: {
        clientId,
        status: "Activo",
      },
      status: "Pendiente",
      sessionDate: {
        not: null,
      },
    },
    orderBy: {
      sessionDate: "asc",
    },
  });
}

