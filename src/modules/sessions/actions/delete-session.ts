"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";

import { deleteSessionActionSchema, type DeleteSessionActionValues } from "../schemas";

export async function deleteSession(
  data: DeleteSessionActionValues,
): Promise<ActionResult<void>> {
  await validateEditorOrAdmin();

  const result = deleteSessionActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { sessionId, clientId } = result.data;

    await prisma.sessionRecord.delete({
      where: { id: sessionId },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`, "page");

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
