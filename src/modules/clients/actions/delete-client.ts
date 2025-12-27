"use server";

import prisma from "@/core/db/prisma";
import { revalidatePath, revalidateTag } from "next/cache";

export async function deleteClient(id: string) {
  try {
    await prisma.client.delete({
      where: { id },
    });

    revalidatePath("/dashboard", "page");
    revalidateTag("dashboard-clients");
    revalidateTag("dashboard-stats");
    return { success: true };
  } catch (error) {
    console.error("Error deleting client:", error);
    return { error: "No se pudo eliminar el cliente." };
  }
}
