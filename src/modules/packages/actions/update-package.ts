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

export async function updatePackage(
  data: UpdatePackageActionValues,
): Promise<ActionResult<ClientPackage>> {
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
    const { packageId, clientId, packageType, totalPrice, status } =
      result.data;

    // Si el nuevo estatus es "Activo", marcar todos los demás paquetes activos como "Terminado"
    if (status === "Activo") {
      await prisma.clientPackage.updateMany({
        where: {
          clientId: clientId,
          status: "Activo",
          id: { not: packageId }, // Excluir el paquete que estamos actualizando
        },
        data: {
          status: "Terminado",
        },
      });
    }

    const updatedPackage = await prisma.clientPackage.update({
      where: { id: packageId },
      data: {
        packageType,
        totalPrice,
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`);

    return { success: true, data: updatedPackage };
  } catch (error) {
    return handleActionError(error);
  }
}
