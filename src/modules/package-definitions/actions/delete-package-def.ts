"use server";

import { revalidateTag } from "next/cache";

import { validateAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { deletePackageDefSchema, type DeletePackageDefInput } from "../schemas";

export async function deletePackageDefinition(
  input: DeletePackageDefInput
): Promise<ActionResult<void>> {
  const result = deletePackageDefSchema.safeParse(input);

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

    const usageCount = await prisma.clientPackage.count({
      where: {
        packageType: packageDefId,
      },
    });

    if (usageCount > 0) {
      return {
        success: false,
        warning: {
          code: APP_ERROR_CODES.PACKAGE_DEF_IN_USE,
          message: getErrorMessage(APP_ERROR_CODES.PACKAGE_DEF_IN_USE),
          data: { inUse: true, affectedClients: usageCount },
        },
      };
    }

    await prisma.packageDefinition.delete({
      where: { id: packageDefId },
    });

    revalidateTag("package-definitions", { expire: 0 });

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
