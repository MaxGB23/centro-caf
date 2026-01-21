import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

/**
 * Fetch base client data without any relations.
 * This is the atomic query for client information.
 */
export async function getClientBase(clientId: string) {
  await validateSession();
  return prisma.client.findUnique({
    where: { id: clientId },
    select: {
      id: true,
      name: true,
      age: true,
      email: true,
      phone: true,
      pathology: true,
      notes: true,
      status: true,
      createdAt: true,
    },
  });
}
