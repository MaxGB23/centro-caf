"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";

import { deletePackageActionSchema, type DeletePackageActionValues } from "../schemas";

export async function deletePackage(data: DeletePackageActionValues): Promise<ActionResult<void>> {
  await validateEditorOrAdmin();

  const result = deletePackageActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { packageId } = result.data;
    // Ignoramos result.data.clientId.

    // 1. Obtener el 'clientId' real ANTES de borrar
    const existingPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: { clientId: true },
    });

    if (!existingPackage) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }

    const realClientId = existingPackage.clientId;

    await prisma.clientPackage.delete({
      where: { id: packageId },
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`, "page");

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
