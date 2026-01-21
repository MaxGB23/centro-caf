import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

/**
 * Fetch base data for all clients without any relations.
 * Supports pagination for scalability.
 */
export async function getPaginatedClients(options?: {
  limit?: number;
  offset?: number;
}) {
  await validateSession();
  return prisma.client.findMany({
    select: {
      id: true,
      name: true,
      age: true,
      pathology: true,
      status: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: options?.limit,
    skip: options?.offset,
  });
}
