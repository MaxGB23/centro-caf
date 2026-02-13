"use server";

import { revalidateTag } from "next/cache";

import { validateAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { updatePackageDefStatusSchema, type UpdatePackageDefStatusInput } from "../schemas";

export async function updatePackageDefStatus(
  input: UpdatePackageDefStatusInput,
): Promise<ActionResult<void>> {
  const result = updatePackageDefStatusSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateAdmin();
    const { packageDefId } = result.data;

    const pkg = await prisma.packageDefinition.findUnique({
      where: { id: packageDefId },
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
      where: { id: packageDefId },
      data: { status: newStatus },
    });

    // @ts-ignore
    revalidateTag("package-definitions", { expire: 0 });
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
