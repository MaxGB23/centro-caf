"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import type { Prisma, SessionRecord } from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";

import { updateSessionStatusSchema, type UpdateSessionStatusInput, type SessionPrisma } from "../schemas";

export async function updateSessionStatus(
  input: UpdateSessionStatusInput
): Promise<ActionResult<SessionPrisma>> {
  const result = updateSessionStatusSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { sessionId, status } = result.data;

    const existingSession = await prisma.sessionRecord.findUnique({
      where: { id: sessionId },
      include: { clientPackage: true },
    });

    if (!existingSession) {
      return {
        success: false,
        code: APP_ERROR_CODES.SESSION_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.SESSION_NOT_FOUND),
      };
    }

    const realClientId = existingSession.clientPackage.clientId;

    if (!existingSession.sessionDate) {
      return {
        success: false,
        code: APP_ERROR_CODES.SESSION_DATE_REQUIRED,
        error: getErrorMessage(APP_ERROR_CODES.SESSION_DATE_REQUIRED),
      };
    }

    const dataToUpdate: Prisma.SessionRecordUpdateInput = {
      status,
    };

    const updatedSession = await prisma.sessionRecord.update({
      where: { id: sessionId },
      data: dataToUpdate,
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`);

    return { success: true, data: updatedSession };
  } catch (error) {
    return handleActionError(error);
  }
}
