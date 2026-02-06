"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import type { ClientPackage } from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";

import { updatePackageActionSchema, type UpdatePackageActionInput } from "../schemas";

export async function updatePackage(data: UpdatePackageActionInput): Promise<ActionResult<ClientPackage>> {
  const result = updatePackageActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();
    const { packageId, packageType, totalPrice, status } = result.data;

    // 1. Obtener el paquete actual para conocer su dueño (clientId)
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

    if (status === "Activo") {
      await prisma.clientPackage.updateMany({
        where: {
          clientId: realClientId,
          status: "Activo",
          id: { not: packageId },
        },
        data: {
          status: "Terminado",
        },
      });
    }

    const pkg = await prisma.clientPackage.update({
      where: { id: packageId },
      data: {
        packageType,
        totalPrice,
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`, "page");

    return { success: true, data: pkg };
  } catch (error) {
    return handleActionError(error);
  }
}
