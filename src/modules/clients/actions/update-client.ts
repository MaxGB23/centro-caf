"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { ActionResult } from "@/types";

import { updateClientFormSchema } from "../schemas";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import { Client } from "@/core/db/generated/prisma/client";

const updateClientActionSchema = updateClientFormSchema.extend({
  id: z.string().uuid(),
});

export async function updateClient(data: z.infer<typeof updateClientActionSchema>): Promise<ActionResult<Client>> {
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
    const { id, name, age, pathology, email, phone, notes, status } = result.data;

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
