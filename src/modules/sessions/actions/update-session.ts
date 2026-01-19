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

const updateSessionSchema = z.object({
  sessionId: z.string().uuid(),
  sessionDate: z.coerce.date(),
  status: z.nativeEnum(SessionStatus),
  clientId: z.string().uuid(),
});

export async function updateSession(data: z.infer<typeof updateSessionSchema>): Promise<ActionResult<SessionRecord>> {
  await validateEditorOrAdmin();

  const result = updateSessionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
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

    return { success: true, data: session };
  } catch (error) {
    return handleActionError(error);
  }
}
