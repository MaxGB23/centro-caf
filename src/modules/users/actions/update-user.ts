"use server";

import { adminAction } from "@/core/auth/action-utils";
import { UserManagementService } from "../services/user-management.service";
import { UpdateUserInput } from "../schemas";
import { revalidatePath } from "next/cache";
import { PRISMA_ERROR_CODES, APP_ERROR_CODES } from "@/core/errors/error-codes";

export async function updateUser(data: UpdateUserInput) {
    try {
        const result = await adminAction(async () => {
            return await UserManagementService.updateUserAsAdmin(data.id, data);
        });
        
        revalidatePath("/dashboard/administracion/usuarios");
        
        // Retornar con advertencia si existe
        if (result.warning) {
            return { success: true, warning: result.warning };
        }
        
        return { success: true };
    } catch (error: any) {
        console.error("Error updating user:", error);
        
        // Prisma unique constraint violation (email duplicado)
        if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
             return { success: false, error: APP_ERROR_CODES.USER_ALREADY_EXISTS };
        }
        
        return { success: false, error: APP_ERROR_CODES.FAILED_TO_UPDATE_USER };
    }
}
