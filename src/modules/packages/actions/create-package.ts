"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import type { ClientPackage } from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import { parseDateOnly } from "@/shared/utils/date-helpers";
import type { ActionResult } from "@/types";
import { createPackageActionSchema } from "../schemas";
import type { CreatePackageActionInput } from "../schemas";

export async function createPackage(data: CreatePackageActionInput): Promise<ActionResult<ClientPackage>> {
  const result = createPackageActionSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { clientId, packageType, totalPrice, startDate } = result.data;

    const parentClient = await prisma.client.findUnique({
      where: { id: clientId },
      select: { id: true },
    });

    if (!parentClient) {
      return {
        success: false,
        code: APP_ERROR_CODES.CLIENT_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.CLIENT_NOT_FOUND),
      };
    }

    await prisma.clientPackage.updateMany({
      where: {
        clientId,
        status: "Activo",
      },
      data: {
        status: "Terminado",
      },
    });

    const pkg = await prisma.clientPackage.create({
      data: {
        clientId,
        packageType,
        totalPrice,
        startDate: parseDateOnly(startDate),
        status: "Activo",
      },
    });

    revalidatePath(`/dashboard/cliente/${parentClient.id}`, "page");

    return { success: true, data: pkg };
  } catch (error) {
    return handleActionError(error);
  }
}
