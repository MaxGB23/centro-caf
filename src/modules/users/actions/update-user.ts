"use server";

import { revalidatePath } from "next/cache";
import { validateAdmin } from "@/core/auth/guards";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import {
  type UpdateUserActionInput,
  updateUserActionSchema,
} from "../schemas";
import { UserManagementService } from "../services/user-management.service";

export async function updateUser(
  input: UpdateUserActionInput,
): Promise<ActionResult<void>> {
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

    const { userId, data } = result.data;
    const { name, email, password, role, position, confirmPassword } = data;

    const serviceResult = await UserManagementService.updateUserAsAdmin(userId, {
      name,
      email,
      password,
      confirmPassword,
      role,
      position,
    });

    revalidatePath("/dashboard/administracion/usuarios");

    // Si el servicio retorna un warning (ej: usuario actualizado pero contraseña falló)
    // lo propagamos al cliente
    if (serviceResult?.warning) {
      return {
        success: false,
        warning: serviceResult.warning,
      };
    }

    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
