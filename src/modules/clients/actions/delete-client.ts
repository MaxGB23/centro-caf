"use server";

import prisma from "@/core/db/prisma";
import { revalidatePath } from "next/cache";

export async function deleteClient(id: string) {
  try {
    await prisma.client.delete({
      where: { id },
    });

    revalidatePath("/dashboard", "page");
    return { success: true };
  } catch (error) {
    console.error("Error deleting client:", error);
    return { error: "No se pudo eliminar el cliente." };
  }
}
