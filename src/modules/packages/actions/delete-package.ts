"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { mapActionError } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

const deletePackageSchema = z.object({
  packageId: z.string().uuid(),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deletePackage(data: z.infer<typeof deletePackageSchema>): Promise<void> {
  await validateEditorOrAdmin();

  const result = deletePackageSchema.safeParse(data);

  if (!result.success) {
    throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);
  }

  try {
    const { packageId } = result.data;

    // Get client ID before deleting for revalidation
    const clientPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: { clientId: true },
    });

    if (!clientPackage) {
      throw new Error(APP_ERROR_CODES.PACKAGE_NOT_FOUND);
    }

    await prisma.clientPackage.delete({
      where: { id: packageId },
    });

    revalidatePath(`/dashboard/cliente/${clientPackage.clientId}`, "page");
  } catch (error) {
    throw mapActionError(error);
  }
}
