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
  clientId: z.string().uuid(),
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
    const { packageId, clientId } = result.data;

    // Use deleteMany to avoid throwing an error if the record doesn't exist
    // This allows us to handle the "not found" case as a business logic result (idempotent success)
    await prisma.clientPackage.deleteMany({
      where: {
        id: packageId,
        clientId: clientId
      },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`, "page");

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
