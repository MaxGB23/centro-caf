"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { SessionStatus } from "@/core/db/generated/prisma/client";
import { z } from "zod";

const updateSessionSchema = z.object({
  sessionId: z.string().uuid(),
  sessionDate: z.coerce.date(),
  status: z.nativeEnum(SessionStatus),
  clientId: z.string().uuid(),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function updateSession(data: z.infer<typeof updateSessionSchema>) {
  await validateEditorOrAdmin();

  const result = updateSessionSchema.safeParse(data);

  if (!result.success) {
    throw new Error("Datos inválidos");
  }

  try {
    const { sessionId, sessionDate, status, clientId } = result.data;

    const session = await prisma.sessionRecord.update({
      where: { id: sessionId },
      data: {
        sessionDate,
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`);

    return session;
  } catch (error) {
    console.error("Error updating session:", error);
    throw new Error("Error al actualizar la sesión");
  }
}
