"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validateAdmin } from "@/core/auth/guards";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { UserManagementService } from "../services/user-management.service";

const deleteUserSchema = z.object({
  id: z.string().min(1, "ID de usuario requerido"),
});

export async function deleteUser(
  data: z.infer<typeof deleteUserSchema>,
): Promise<ActionResult<void>> {
  const result = deleteUserSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateAdmin();

    const { id } = result.data;

    await UserManagementService.deleteUserAsAdmin(id);

    revalidatePath("/dashboard/administracion/usuarios");
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
