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
import { parseDateOnly } from "@/shared/utils/date-helpers";
import { createPackageFormSchema } from "../schemas";

const createPackageActionSchema = createPackageFormSchema.extend({
  clientId: z.string().uuid(),
})

export async function createPackage(data: z.infer<typeof createPackageActionSchema>): Promise<ActionResult<ClientPackage>> {
  await validateEditorOrAdmin();

  const result = createPackageActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { clientId, packageType, totalPrice, startDate } = result.data;

    // Marcar todos los paquetes activos existentes como "Terminado"
    await prisma.clientPackage.updateMany({
      where: {
        clientId,
        status: "Activo",
      },
      data: {
        status: "Terminado",
      },
    });

    const newPackage = await prisma.clientPackage.create({
      data: {
        clientId,
        packageType,
        totalPrice,
        startDate: parseDateOnly(startDate),
        status: "Activo",
      },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`, "page");

    return { success: true, data: newPackage };
  } catch (error) {
    return handleActionError(error);
  }
}
