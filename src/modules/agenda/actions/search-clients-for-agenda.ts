"use server";

import prisma from "@/core/db/prisma";
import { validateSession } from "@/core/auth/guards";

export async function searchClientsForAgenda(query: string) {
  await validateSession();

  if (!query || query.length < 2) return [];

  const clients = await prisma.client.findMany({
    where: {
      name: { contains: query, mode: "insensitive" },
      status: "Activo",
    },
    select: {
      id: true,
      name: true,
    },
    take: 10,
    orderBy: { name: "asc" },
  });

  return clients;
}
