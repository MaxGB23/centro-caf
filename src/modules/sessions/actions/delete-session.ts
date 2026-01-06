"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";

const deleteSessionSchema = z.object({
  sessionId: z.string().uuid(),
  clientId: z.string().uuid(), // Needed for revalidation
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deleteSession(data: z.infer<typeof deleteSessionSchema>) {
  await validateEditorOrAdmin();

  const result = deleteSessionSchema.safeParse(data);

  if (!result.success) {
    throw new Error("Datos inválidos");
  }

  try {
    await prisma.sessionRecord.delete({
      where: { id: result.data.sessionId },
    });

    revalidatePath(`/dashboard/cliente/${result.data.clientId}`, "page");
  } catch (error) {
    console.error("Error deleting session:", error);
    throw new Error("Error al eliminar la sesión");
  }
}
