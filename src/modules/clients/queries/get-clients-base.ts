import prisma from "@/core/db/prisma";

/**
 * Fetch base data for all clients without any relations.
 * Supports pagination for scalability.
 */
export async function getClientsBase(options?: {
  limit?: number;
  offset?: number;
}) {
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
