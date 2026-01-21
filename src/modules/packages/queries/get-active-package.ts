import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

/**
 * Fetch only the active package for a client.
 * Returns the package with status "Activo", or the most recent package if none are active.
 */
export async function getActivePackage(clientId: string) {
  await validateSession();
  // First try to find an active package
  const activePackage = await prisma.clientPackage.findFirst({
    where: {
      clientId,
      status: "Activo",
    },
    orderBy: {
      startDate: "desc",
    },
  });

  if (activePackage) return activePackage;

  // If no active package, return the most recent one
  return prisma.clientPackage.findFirst({
    where: { clientId },
    orderBy: {
      startDate: "desc",
    },
  });
}
