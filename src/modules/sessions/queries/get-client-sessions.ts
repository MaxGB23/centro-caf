import prisma from "@/core/db/prisma";

export async function getClientSessions(
  clientId: string,
  options?: {
    limit?: number;
    offset?: number;
  }
) {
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
      sessionDate: "desc",
    },
    take: options?.limit,
    skip: options?.offset,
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
