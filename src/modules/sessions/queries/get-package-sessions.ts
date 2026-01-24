import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

/**
 * Fetch sessions for a specific package.
 * Supports pagination for scalability.
 */
export async function getPackageSessions(
  packageId: string,
  options?: {
    limit?: number;
    offset?: number;
  },
) {
  await validateSession();
  const sessions = await prisma.sessionRecord.findMany({
    where: { clientPackageId: packageId },
    select: {
      id: true,
      sessionNumber: true,
      sessionDate: true,
      status: true,
      createdAt: true,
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
    status: s.status,
  }));
}
