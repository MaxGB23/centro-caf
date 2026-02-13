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
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

export async function updatePackage(input: UpdatePackageActionInput): Promise<ActionResult<ClientPackage>> {
  const result = updatePackageActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();
    const { packageId, packageType, totalPrice, status, startDate } = result.data;

    // 1. Obtener el paquete actual para validar y conocer su dueño
    const existingPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: { clientId: true, packageType: true },
    });

    if (!existingPackage) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }

    // Validación de tipo de paquete dinámico
    // Si cambia el tipo, el NUEVO tipo debe estar Activo.
    if (existingPackage.packageType !== packageType) {
      const definitions = await getCachedPackageDefinitions();
      const def = definitions.find((d) => d.id === packageType);

      if (!def) {
        return {
          success: false,
          code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
          error: `El tipo de paquete '${packageType}' no existe.`,
        };
      }

      if (def.status !== "Activo") {
        return {
          success: false,
          code: APP_ERROR_CODES.VALIDATION_ERROR,
          error: `El paquete '${def.name}' está inactivo y no se puede seleccionar.`,
        };
      }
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
        startDate: new Date(startDate),
      },
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`, "page");

    return { success: true, data: pkg };
  } catch (error) {
    return handleActionError(error);
  }
}
