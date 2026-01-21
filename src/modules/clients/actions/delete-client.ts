"use server";

import prisma from "@/core/db/prisma";
import { revalidatePath } from "next/cache";
import { handleActionError } from "@/core/errors/handle-action-error";
import { ActionResult } from "@/types";

import { validateEditorOrAdmin } from "@/core/auth/guards";

import { z } from "zod";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

const deleteClientSchema = z.object({
  id: z.string().uuid(),
});

export async function deleteClient(id: string): Promise<ActionResult<void>> {
  await validateEditorOrAdmin();

  const result = deleteClientSchema.safeParse({ id });

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.USER_NOT_FOUND,
      error: getErrorMessage(APP_ERROR_CODES.USER_NOT_FOUND)
    };
  }

  try {
    await prisma.client.delete({
      where: { id },
    });

    revalidatePath("/dashboard", "page");
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
