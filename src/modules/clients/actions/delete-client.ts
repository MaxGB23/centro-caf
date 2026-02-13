"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { deleteClientActionSchema, type DeleteClientActionValues } from "../schemas";

export async function deleteClient(input: DeleteClientActionValues): Promise<ActionResult<void>> {
  const result = deleteClientActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.CLIENT_NOT_FOUND,
      error: getErrorMessage(APP_ERROR_CODES.CLIENT_NOT_FOUND),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { clientId } = result.data;

    const existingClient = await prisma.client.findUnique({
      where: { id: clientId },
      select: { id: true },
    });

    if (!existingClient) {
      return {
        success: false,
        code: APP_ERROR_CODES.CLIENT_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.CLIENT_NOT_FOUND),
      };
    }

    const realClientId = existingClient.id;

    await prisma.client.delete({
      where: { id: realClientId },
    });

    revalidatePath("/dashboard", "page");
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
