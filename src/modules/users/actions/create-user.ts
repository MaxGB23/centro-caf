"use server";

import { adminAction } from "@/core/auth/action-utils";
import { UserManagementService } from "../services/user-management.service";
import { CreateUserInput } from "../schemas";
import { revalidatePath } from "next/cache";
import { PRISMA_ERROR_CODES, APP_ERROR_CODES } from "@/core/errors/error-codes";

export async function createUser(data: CreateUserInput) {
    try {
        await adminAction(async () => {
            await UserManagementService.createUserAsAdmin(data);
        });
        
        revalidatePath("/dashboard/administracion/usuarios");
        return { success: true };
    } catch (error: any) {
        console.error("Error creating user:", error);
        
        // Prisma unique constraint violation (email duplicado)
        if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
            return { success: false, error: APP_ERROR_CODES.USER_ALREADY_EXISTS };
        }
        
        // Better Auth errors o errores genéricos
        const code = error.body?.code || error.code || APP_ERROR_CODES.FAILED_TO_CREATE_USER;
        return { success: false, error: code };
    }
}
