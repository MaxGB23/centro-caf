"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import {
  type SessionRecord,
  SessionStatus,
} from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import { parseCDMXToUTC } from "@/shared/utils/date-helpers";
import type { ActionResult } from "@/types";
import { updateSessionActionSchema, type UpdateSessionActionValues } from "../schemas";

export async function updateSession(
  data: UpdateSessionActionValues,
): Promise<ActionResult<SessionRecord>> {
  await validateEditorOrAdmin();

  const result = updateSessionActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { sessionId, sessionDate, sessionTime, status } = result.data;

    // Obtener clientId de la DB (source of truth) antes de actualizar
    const existingSession = await prisma.sessionRecord.findUnique({
      where: { id: sessionId },
      include: {
        clientPackage: {
          select: { clientId: true },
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

    const realClientId = existingSession.clientPackage.clientId;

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
