"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { SessionStatus } from "@/core/db/generated/prisma/client";
import { z } from "zod";
import { mapActionError } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

const updateSessionSchema = z.object({
  sessionId: z.string().uuid(),
  sessionDate: z.coerce.date(),
  status: z.nativeEnum(SessionStatus),
  clientId: z.string().uuid(),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

import { SessionRecord } from "@/core/db/generated/prisma/client";

export async function updateSession(data: z.infer<typeof updateSessionSchema>): Promise<SessionRecord> {
  await validateEditorOrAdmin();

  const result = updateSessionSchema.safeParse(data);

  if (!result.success) {
    throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);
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
    throw mapActionError(error);
  }
}
