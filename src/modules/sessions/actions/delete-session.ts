"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";

const deleteSessionSchema = z.object({
  sessionId: z.string().uuid(),
  clientId: z.string().uuid(), // Needed for revalidation
});

export async function deleteSession(data: z.infer<typeof deleteSessionSchema>) {
  const result = deleteSessionSchema.safeParse(data);

  if (!result.success) {
    return { error: "Datos inválidos" };
  }

  try {
    await prisma.sessionRecord.delete({
      where: { id: result.data.sessionId },
    });

    revalidatePath(`/dashboard/cliente/${result.data.clientId}`, "page");
    revalidateTag(`client-${result.data.clientId}`);
    revalidateTag("dashboard-stats");

    return { success: true };
  } catch (error) {
    console.error("Error deleting session:", error);
    return { error: "Error al eliminar la sesión" };
  }
}
