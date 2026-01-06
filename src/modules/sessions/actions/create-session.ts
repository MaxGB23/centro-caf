"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { SessionStatus } from "@/core/db/generated/prisma/client";
import { z } from "zod";

const createSessionSchema = z.object({
  packageId: z.string().uuid(),
  sessionDate: z.coerce.date(),
  status: z.nativeEnum(SessionStatus),
  notes: z.string().optional(),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function createSession(data: z.infer<typeof createSessionSchema>) {
  await validateEditorOrAdmin();

  const result = createSessionSchema.safeParse(data);

  if (!result.success) {
    throw new Error("Datos inválidos");
  }

  try {
    const { packageId, sessionDate, status } = result.data;

    // Obtener el paquete para verificar el tipo y las sesiones existentes
    const clientPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      include: {
        sessions: true,
      },
    });

    if (!clientPackage) {
      throw new Error("Paquete no encontrado");
    }

    // Mapeo de tipos de paquete a número máximo de sesiones
    const packageSessionLimits: Record<string, number> = {
      S1: 1,
      S5: 5,
      S10: 10,
      S15: 15,
      S20: 20,
    };

    const maxSessions = packageSessionLimits[clientPackage.packageType];
    const currentSessionsCount = clientPackage.sessions.length;

    // Validar que no se exceda el límite de sesiones
    if (currentSessionsCount >= maxSessions) {
      throw new Error(`No se pueden agregar más sesiones. El paquete permite un máximo de ${maxSessions}.`);
    }

    const session = await prisma.sessionRecord.create({
      data: {
        clientPackageId: packageId,
        sessionNumber: currentSessionsCount + 1,
        sessionDate,
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${clientPackage.clientId}`);

    return session;
  } catch (error: any) {
    if (error.message.includes("No se pueden agregar más sesiones")) {
      throw error; // Re-throw specific logic error
    }
    console.error("Error creating session:", error);
    throw new Error("Error al registrar la sesión");
  }
}
