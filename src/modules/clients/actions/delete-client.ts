"use server";

import prisma from "@/core/db/prisma";
import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deleteClient(id: string) {
  await validateEditorOrAdmin();

  try {
    await prisma.client.delete({
      where: { id },
    });

    revalidatePath("/dashboard", "page");
  } catch (error) {
    console.error("Error deleting client:", error);
    throw new Error("No se pudo eliminar el cliente.");
  }
}
