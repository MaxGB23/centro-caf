"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import type { ClientPackage } from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";

import { updatePackageActionSchema, type UpdatePackageActionValues } from "../schemas";

export async function updatePackage(data: UpdatePackageActionValues): Promise<ActionResult<ClientPackage>> {
  await validateEditorOrAdmin();
  const result = updatePackageActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { packageId, packageType, totalPrice, status } = result.data;
    // Ignoramos result.data.clientId (si viniera), usamos la DB como source of truth.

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

    // Si el nuevo estatus es "Activo", marcar todos los demás paquetes activos como "Terminado"
    if (status === "Activo") {
      await prisma.clientPackage.updateMany({
        where: {
          clientId: realClientId, // Usamos el ID real de la DB, no del frontend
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
