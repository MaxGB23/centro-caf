"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { SessionStatus } from "@/core/db/generated/prisma/client";
import { z } from "zod";
import { handleActionError } from "@/core/errors/handle-action-error";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import { SessionRecord } from "@/core/db/generated/prisma/client";
import { ActionResult } from "@/types";

import { createSessionFormSchema } from "../schemas";
import { parseCDMXToUTC } from "@/shared/utils/date-helpers";

export async function createSession(data: z.infer<typeof createSessionFormSchema>): Promise<ActionResult<SessionRecord>> {
  await validateEditorOrAdmin();

  const result = createSessionFormSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { packageId, sessionDate, sessionTime, status } = result.data; // Now strings

    // Obtener el paquete para verificar el tipo y las sesiones existentes
    const clientPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      include: {
        sessions: true,
      },
    });

    if (!clientPackage) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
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
      return {
        success: false,
        code: APP_ERROR_CODES.MAX_SESSIONS_REACHED,
        error: getErrorMessage(APP_ERROR_CODES.MAX_SESSIONS_REACHED),
      };
    }

    const session = await prisma.sessionRecord.create({
      data: {
        clientPackageId: packageId,
        sessionNumber: currentSessionsCount + 1,
        sessionDate: parseCDMXToUTC(sessionDate, sessionTime), // ✅ Safe helper usage
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${clientPackage.clientId}`);

    return { success: true, data: session };
  } catch (error: any) {
    return handleActionError(error);
  }
}
