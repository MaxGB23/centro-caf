"use server";

import prisma from "@/core/db/prisma";
import { validateAdmin } from "@/core/auth/guards";
import { revalidatePath } from "next/cache";

export async function getPackageDefinitions() {
  await validateAdmin();

  const packageDefinitions = await prisma.packageDefinition.findMany({
    orderBy: { price: "asc" },
  });

  return packageDefinitions;
}

export async function getActivePackageDefinitions() {
  // No admin validation needed, just auth (handled by middleware usually, or we can add verifySession)
  // For now assuming the route is protected
  
  const packageDefinitions = await prisma.packageDefinition.findMany({
    where: { isActive: true },
    orderBy: { price: "asc" },
  });

  return packageDefinitions;
}
