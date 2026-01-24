"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { validateAdmin } from "@/core/auth/guards";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import { updateUserFormSchema } from "../schemas";
import { UserManagementService } from "../services/user-management.service";

type UpdateUserResult =
  | { success: true; data: void }
  | { success: true; data: void; warning: string }
  | { success: false; code: string; error: string };

export async function updateUser(
  data: z.infer<typeof updateUserFormSchema>,
): Promise<UpdateUserResult> {
  await validateAdmin();

  const result = updateUserFormSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { id, name, email, password, role, position } = result.data;

    const serviceResult = await UserManagementService.updateUserAsAdmin(id, {
      id,
      name,
      email,
      password,
      confirmPassword: result.data.confirmPassword,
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
