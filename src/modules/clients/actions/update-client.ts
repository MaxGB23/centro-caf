"use server";

import { revalidatePath } from "next/cache";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import type { Client } from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { type PatchClientActionInput, patchClientActionSchema } from "../schemas";

export async function updateClient(data: PatchClientActionInput): Promise<ActionResult<Client>> {
  await validateEditorOrAdmin();

  const result = patchClientActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { id, ...dataToUpdate } = result.data;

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

    const client = await prisma.client.update({
      where: { id: existingClient.id },
      data: {
        ...dataToUpdate,
      },
    });

    revalidatePath(`/dashboard/cliente/${existingClient.id}`, "page");
    return { success: true, data: client };
  } catch (error) {
    return handleActionError(error);
  }
}
