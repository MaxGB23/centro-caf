"use server";

import { revalidatePath } from "next/cache";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import type { Client } from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { type UpdateClientActionValues, updateClientActionSchema } from "../schemas";

export async function updateClient(data: UpdateClientActionValues): Promise<ActionResult<Client>> {
  await validateEditorOrAdmin();

  const result = updateClientActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { id, name, age, pathology, email, phone, notes, status } =
      result.data;

    const client = await prisma.client.update({
      where: { id },
      data: {
        name,
        age,
        pathology,
        email: email || null,
        phone: phone || null,
        notes: notes || null,
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${id}`, "page");

    return { success: true, data: client };
  } catch (error) {
    return handleActionError(error);
  }
}
