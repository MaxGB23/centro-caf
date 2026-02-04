"use server";

import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { type PackageType } from "@/modules/packages/schemas";
import { type SessionStatus } from "@/modules/sessions/schemas";

export async function getClientSessions(
  clientId: string,
  options?: {
    limit?: number;
    offset?: number;
  },
) {
  await validateSession();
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

  return sessions.map((s) => ({
    id: s.id,
    sessionNumber: s.sessionNumber,
    date: s.sessionDate,
    packageId: s.clientPackage.id,
    packageType: s.clientPackage.packageType as PackageType,
    status: s.status as SessionStatus,
  }));
}

export async function getNextSession(clientId: string) {
  await validateSession();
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
