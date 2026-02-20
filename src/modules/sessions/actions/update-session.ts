"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import { parseCDMXToUTC } from "@/shared/utils/date-helpers";
import {
  calculateUsedSlots,
} from "@/shared/utils/package-utils";
import type { ActionResult } from "@/types";
import { updateSessionActionSchema, type UpdateSessionActionInput, type SessionPrisma } from "../schemas";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

export async function updateSession(input: UpdateSessionActionInput): Promise<ActionResult<SessionPrisma>> {
  const result = updateSessionActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { sessionId, sessionDate, sessionTime, status } = result.data;

    // Obtener clientId y siblings si es necesario validar cupo
    const existingSession = await prisma.sessionRecord.findUnique({
      where: { id: sessionId },
      include: {
        clientPackage: {
          include: { sessions: true }, // Fetched for validation
        },
      },
    });

    if (!existingSession) {
      return {
        success: false,
        code: APP_ERROR_CODES.SESSION_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.SESSION_NOT_FOUND),
      };
    }

    // Validation: If changing from Cancelada -> Consuming State (Pendiente/Asistida)
    // We must check if there is room in the package.
    const isResurrecting = existingSession.status === "Cancelada" && status !== "Cancelada";

    if (isResurrecting) {
      const { clientPackage } = existingSession;

      const definitions = await getCachedPackageDefinitions();
      const def = definitions.find(d => d.id === clientPackage.packageType);
      const maxSessions = def ? def.sessions : 0;

      const usedSlots = calculateUsedSlots(clientPackage.sessions);

      if (usedSlots >= maxSessions) {
        return {
          success: false,
          code: APP_ERROR_CODES.MAX_SESSIONS_REACHED,
          error: getErrorMessage(APP_ERROR_CODES.MAX_SESSIONS_REACHED),
        };
      }
    }

    const realClientId = existingSession.clientPackage.clientId;

    // ✅ Fase 1: Validar conflicto de horario (Double Booking)
    // Solo aplica si el nuevo status es activo (Pendiente o Asistida)
    const isActiveStatus = status === "Pendiente" || status === "Asistida";

    if (isActiveStatus) {
      const sessionDateUTC = parseCDMXToUTC(sessionDate, sessionTime);

      const conflictingSession = await prisma.sessionRecord.findFirst({
        where: {
          id: { not: sessionId }, // Excluir la sesión actual (evita auto-conflicto)
          sessionDate: sessionDateUTC,
          status: { in: ["Pendiente", "Asistida"] },
        },
        select: { id: true },
      });

      if (conflictingSession) {
        return {
          success: false,
          code: APP_ERROR_CODES.SCHEDULE_CONFLICT,
          error: getErrorMessage(APP_ERROR_CODES.SCHEDULE_CONFLICT),
        };
      }
    }

    const session = await prisma.sessionRecord.update({
      where: { id: sessionId },
      data: {
        sessionDate: parseCDMXToUTC(sessionDate, sessionTime), // ✅ Safe helper usage
        status,
      },
    });

    // Usar clientId obtenido de la DB (seguro)
    revalidatePath(`/dashboard/cliente/${realClientId}`);

    return { success: true, data: session };
  } catch (error) {
    return handleActionError(error);
  }
}
