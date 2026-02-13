"use server";

import { revalidateTag } from "next/cache";

import { validateAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import type { PackageDefinition } from "@/core/db/generated/prisma/client";
import { updatePackageDefSchema, type UpdatePackageDefInput } from "../schemas";

export async function updatePackageDef(
  input: UpdatePackageDefInput,
): Promise<ActionResult<PackageDefinition>> {
  const result = updatePackageDefSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateAdmin();

    const { packageDefId, name, price, status, description } = result.data;

    const pkg = await prisma.packageDefinition.update({
      where: { id: packageDefId },
      data: {
        name,
        price,
        status,
        description: description || null,
      },
    });

    // @ts-ignore
    revalidateTag("package-definitions", { expire: 0 });
    return { success: true, data: pkg };
  } catch (error) {
    return handleActionError(error);
  }
}
