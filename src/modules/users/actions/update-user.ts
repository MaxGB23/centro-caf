"use server";

import { validateAdmin } from "@/core/auth/guards";
import { UserManagementService } from "../services/user-management.service";
import { UpdateUserInput } from "../schemas";
import { revalidatePath } from "next/cache";
import { PRISMA_ERROR_CODES, APP_ERROR_CODES } from "@/core/errors/error-codes";

export async function updateUser(data: UpdateUserInput) {
    await validateAdmin();

    let result;
    try {
        result = { warning: "FAILED_TO_UPDATE_PASSWORD" };
        // result = await UserManagementService.updateUserAsAdmin(data.id, data);
    } catch (error: any) {
             // Prisma unique constraint violation (email duplicado)
        if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
                throw new Error(APP_ERROR_CODES.USER_ALREADY_EXISTS);
        }
        throw error;
    }
    
    revalidatePath("/dashboard/administracion/usuarios");
    
    // Retornar con advertencia si existe
    if (result?.warning) {
        return { success: true, warning: result.warning };
    }
    
    return { success: true };
}
