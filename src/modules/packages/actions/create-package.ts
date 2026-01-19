"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { handleActionError } from "@/core/errors/handle-action-error";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import { ClientPackage } from "@/core/db/generated/prisma/client";
import { ActionResult } from "@/types";

import { createPackageFormSchema } from "../schemas";

// Action expects Date object, but schema validates string date input.
// We relax the schema slightly for the action or trust safeParse handles coercion if we adjust it.
// Actually, createPackageFormSchema expects startDate as STRING (from input). 
// The action currently expects inferred type.

export async function createPackage(data: z.infer<typeof createPackageFormSchema>): Promise<ActionResult<ClientPackage>> {
  await validateEditorOrAdmin();

  const result = createPackageFormSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { clientId, packageType, totalPrice, startDate } = result.data;

    // Primero, marcar todos los paquetes activos existentes como "Terminado"
    await prisma.clientPackage.updateMany({
      where: {
        clientId,
        status: "Activo",
      },
      data: {
        status: "Terminado",
      },
    });

    // Ahora crear el nuevo paquete con estatus "Activo"
    // startDate viene como string del esquema compartido, convertimos a Date (local time aware si fuera necesario, o UTC)
    // Asumiendo que el input del cliente ya es YYYY-MM-DD
    const newPackage = await prisma.clientPackage.create({
      data: {
        clientId,
        packageType,
        totalPrice,
        startDate: new Date(startDate), // Conversión explícita
        status: "Activo", // Default status
      },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`);

    return { success: true, data: newPackage };
  } catch (error) {
    return handleActionError(error);
  }
}
