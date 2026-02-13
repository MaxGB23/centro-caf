"use server";

import { revalidatePath } from "next/cache";
import { validateAdmin } from "@/core/auth/guards";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { deleteUserSchema, type DeleteUserActionInput } from "../schemas";
import { UserManagementService } from "../services/user-management.service";

export async function deleteUser(
  input: DeleteUserActionInput,
): Promise<ActionResult<void>> {
  const result = deleteUserSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateAdmin();

    const { userId } = result.data;

    await UserManagementService.deleteUserAsAdmin(userId);

    revalidatePath("/dashboard/administracion/usuarios");
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
