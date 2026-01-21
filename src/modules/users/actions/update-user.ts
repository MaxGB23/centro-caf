"use server";

import { validateAdmin } from "@/core/auth/guards";
import { UserManagementService } from "../services/user-management.service";
import { UpdateUserFormValues } from "../schemas";
import { revalidatePath } from "next/cache";
import { PRISMA_ERROR_CODES, APP_ERROR_CODES } from "@/core/errors/error-codes";

export async function updateUser(data: UpdateUserFormValues) {
    await validateAdmin();

    let result;
    try {
        // result = { warning: "VALIDATION_ERROR" };
        result = await UserManagementService.updateUserAsAdmin(data.id, data);
    } catch (error: any) {
        // email duplicado
        if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
            throw new Error(APP_ERROR_CODES.USER_ALREADY_EXISTS);
        }
        throw error;
    }

    revalidatePath("/dashboard/administracion/usuarios");

    if (result?.warning) {
        return { success: true, warning: result.warning };
    }

    return { success: true };
}
