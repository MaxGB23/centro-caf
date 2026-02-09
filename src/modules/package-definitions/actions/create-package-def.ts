"use server";

import { revalidateTag } from "next/cache";

import { validateAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { createPackageDefSchema, type CreatePackageDefInput } from "../schemas";

export async function createPackageDef(
  data: CreatePackageDefInput,
): Promise<ActionResult<void>> {
  const result = createPackageDefSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateAdmin();

    const { id, name, sessions, price, description } = result.data;

    // Check availability manually to return a clear error message
    const existing = await prisma.packageDefinition.findUnique({
      where: { id },
    });

    if (existing) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_CODE_ALREADY_EXISTS,
        error: `El ID "${id}" ya está en uso.`,
      };
    }

    await prisma.packageDefinition.create({
      data: {
        id,
        name,
        sessions,
        price,
        description: description || null,
        status: "Activo",
      },
    });

    revalidateTag("package-definitions", { expire: 0 });
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
