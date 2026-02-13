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
    // 1. Validate Admin Permissions
    await validateAdmin();
    const { packageDefId } = result.data;

    // 2. Check usages in ClientPackage
    const usageCount = await prisma.clientPackage.count({
      where: {
        packageType: packageDefId,
      },
    });

    // 3. Block if in use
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

    // 4. Delete if safe
    await prisma.packageDefinition.delete({
      where: { id: packageDefId },
    });

    // 5. Revalidate
    // @ts-ignore - The project uses 2 args but types are confused or custom
    revalidateTag("package-definitions", { expire: 0 });

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
