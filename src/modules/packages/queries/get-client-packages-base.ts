import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

/**
 * Fetch base package data without sessions or payments.
 * Supports pagination for scalability.
 */
export async function getClientPackagesBase(
  clientId: string,
  options?: {
    limit?: number;
    offset?: number;
  },
) {
  await validateSession();
  return prisma.clientPackage.findMany({
    where: { clientId },
    select: {
      id: true,
      packageType: true,
      totalPrice: true,
      startDate: true,
      status: true,
      createdAt: true,
    },
    orderBy: {
      startDate: "desc",
    },
    take: options?.limit,
    skip: options?.offset,
  });
}
