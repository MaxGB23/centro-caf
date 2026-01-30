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
      code: APP_ERROR_CODES.CLIENT_NOT_FOUND,
      error: getErrorMessage(APP_ERROR_CODES.CLIENT_NOT_FOUND),
    };
  }

  try {
    const { id } = result.data;

    const existingClient = await prisma.client.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existingClient) {
      return {
        success: false,
        code: APP_ERROR_CODES.CLIENT_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.CLIENT_NOT_FOUND),
      };
    }

    await prisma.client.delete({
      where: { id: existingClient.id },
    });

    revalidatePath("/dashboard", "page");
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
