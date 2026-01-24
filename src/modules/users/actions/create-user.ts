"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { validateAdmin } from "@/core/auth/guards";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import type { ActionResult } from "@/types";
import { createUserFormSchema } from "../schemas";
import { UserManagementService } from "../services/user-management.service";

export async function createUser(
  data: z.infer<typeof createUserFormSchema>,
): Promise<ActionResult<{ userId: string }>> {
  await validateAdmin();

  const result = createUserFormSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    const { name, email, password, role, position } = result.data;

    const user = await UserManagementService.createUserAsAdmin({
      name,
      email,
      password,
      confirmPassword: result.data.confirmPassword,
      role,
      position,
    });

    revalidatePath("/dashboard/administracion/usuarios");
    return { success: true, data: user };
  } catch (error) {
    return handleActionError(error);
  }
}
