"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { deleteClientActionSchema } from "../schemas";

export async function deleteClient(id: string): Promise<ActionResult<void>> {
  await validateEditorOrAdmin();

  const result = deleteClientActionSchema.safeParse({ id });

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.USER_NOT_FOUND,
      error: getErrorMessage(APP_ERROR_CODES.USER_NOT_FOUND),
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
