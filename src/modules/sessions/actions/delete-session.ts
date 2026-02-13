"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";

import { deleteSessionActionSchema, type DeleteSessionActionValues } from "../schemas";

export async function deleteSession(input: DeleteSessionActionValues): Promise<ActionResult<void>> {
  const result = deleteSessionActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { sessionId } = result.data;

    // Obtener clientId de la DB (source of truth) antes de eliminar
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

    await prisma.sessionRecord.delete({
      where: { id: sessionId },
    });

    // Usar clientId obtenido de la DB (seguro)
    revalidatePath(`/dashboard/cliente/${realClientId}`, "page");

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
