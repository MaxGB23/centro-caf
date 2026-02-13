"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import type { Client } from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { createClientFormSchema, type CreateClientActionInput } from "../schemas";

export async function createClient(input: CreateClientActionInput): Promise<ActionResult<Client>> {
  const result = createClientFormSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { name, age, pathology, email, phone, notes } = result.data;

    const client = await prisma.client.create({
      data: {
        name,
        age,
        pathology,
        email: email || null,
        phone: phone || null,
        notes: notes || null,
        status: "Activo",
      },
    });

    revalidatePath("/dashboard", "page");
    return { success: true, data: client };
  } catch (error) {
    return handleActionError(error);
  }
}
