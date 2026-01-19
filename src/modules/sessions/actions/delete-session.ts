"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { handleActionError } from "@/core/errors/handle-action-error";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import { ActionResult } from "@/types";

const deleteSessionSchema = z.object({
  sessionId: z.string().uuid(),
  clientId: z.string().uuid(), // Needed for revalidation
});

export async function deleteSession(data: z.infer<typeof deleteSessionSchema>): Promise<ActionResult<void>> {
  await validateEditorOrAdmin();

  const result = deleteSessionSchema.safeParse(data);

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
