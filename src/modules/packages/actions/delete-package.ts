"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { handleActionError } from "@/core/errors/handle-action-error";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { validateEditorOrAdmin } from "@/core/auth/guards";
import { ActionResult } from "@/types";

const deletePackageSchema = z.object({
  packageId: z.string().uuid(),
});

export async function deletePackage(data: z.infer<typeof deletePackageSchema>): Promise<ActionResult<void>> {
  await validateEditorOrAdmin();

  const result = deletePackageSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { packageId } = result.data;

    // Get client ID before deleting for revalidation
    const clientPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: { clientId: true },
    });

    if (!clientPackage) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }

    await prisma.clientPackage.delete({
      where: { id: packageId },
    });

    revalidatePath(`/dashboard/cliente/${clientPackage.clientId}`, "page");

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
