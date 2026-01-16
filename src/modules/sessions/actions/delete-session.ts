"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { mapActionError } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

const deleteSessionSchema = z.object({
  sessionId: z.string().uuid(),
  clientId: z.string().uuid(), // Needed for revalidation
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deleteSession(data: z.infer<typeof deleteSessionSchema>): Promise<void> {
  await validateEditorOrAdmin();

  const result = deleteSessionSchema.safeParse(data);

  if (!result.success) {
    throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);
  }

  try {
    await prisma.sessionRecord.delete({
      where: { id: result.data.sessionId },
    });

    revalidatePath(`/dashboard/cliente/${result.data.clientId}`, "page");
  } catch (error) {
    throw mapActionError(error);
  }
}
