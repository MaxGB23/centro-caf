"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";

import { terminatePackageActionSchema } from "../schemas";

export async function terminatePackage(input: {
  packageId: string;
}): Promise<ActionResult<void>> {
  const result = terminatePackageActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();
    const { packageId } = result.data;

    // Obtener paquete para saber clientId
    const existingPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: { clientId: true, status: true },
    });

    if (!existingPackage) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }

    if (existingPackage.status === "Terminado") {
      return {
        success: false,
        code: APP_ERROR_CODES.VALIDATION_ERROR,
        error: "El paquete ya está terminado.",
      };
    }

    await prisma.clientPackage.update({
      where: { id: packageId },
      data: {
        status: "Terminado",
      },
    });

    revalidatePath(`/dashboard/cliente/${existingPackage.clientId}`, "page");

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
