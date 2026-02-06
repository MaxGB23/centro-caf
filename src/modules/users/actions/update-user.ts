"use server";

import { revalidatePath } from "next/cache";
import { validateAdmin } from "@/core/auth/guards";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import {
  type UpdateUserActionInput,
  updateUserActionSchema,
} from "../schemas";
import { UserManagementService } from "../services/user-management.service";

type UpdateUserResult =
  | { success: true; data: void }
  | { success: true; data: void; warning: string }
  | { success: false; code: string; error: string };

export async function updateUser(
  input: UpdateUserActionInput,
): Promise<UpdateUserResult> {
  const result = updateUserActionSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateAdmin();

    const { id, data } = result.data;
    const { name, email, password, role, position, confirmPassword } = data;

    const serviceResult = await UserManagementService.updateUserAsAdmin(id, {
      name,
      email,
      password,
      confirmPassword,
      role,
      position,
    });

    revalidatePath("/dashboard/administracion/usuarios");

    if (serviceResult?.warning) {
      return { success: true, data: undefined, warning: serviceResult.warning };
    }

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
