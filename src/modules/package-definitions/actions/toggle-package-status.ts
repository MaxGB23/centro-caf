"use server";

import { revalidateTag } from "next/cache";

import { validateAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { togglePackageDefSchema, type TogglePackageDefInput } from "../schemas";

export async function togglePackageStatus(
  input: TogglePackageDefInput,
): Promise<ActionResult<void>> {
  const result = togglePackageDefSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateAdmin();
    const { id } = result.data;

    const pkg = await prisma.packageDefinition.findUnique({
      where: { id },
    });

    if (!pkg) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }

    const newStatus = pkg.status === "Activo" ? "Inactivo" : "Activo";

    await prisma.packageDefinition.update({
      where: { id },
      data: { status: newStatus },
    });

    revalidateTag("package-definitions", { expire: 0 });
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
