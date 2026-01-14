"use server";

import { validateAdmin } from "@/core/auth/guards";
import { UserManagementService } from "../services/user-management.service";
import { CreateUserInput } from "../schemas";
import { revalidatePath } from "next/cache";
import { PRISMA_ERROR_CODES, APP_ERROR_CODES } from "@/core/errors/error-codes";

export async function createUser(data: CreateUserInput) {
    await validateAdmin();
    
    try {
        await UserManagementService.createUserAsAdmin(data);
    } catch (error: any) {
        // Prisma unique constraint violation (email duplicado)
        if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
            throw new Error(APP_ERROR_CODES.USER_ALREADY_EXISTS);
        }
        
        // Better Auth errors o errores genéricos
        const code = error.body?.code || error.code || APP_ERROR_CODES.FAILED_TO_CREATE_USER;
        throw new Error(code);
    }
    
    revalidatePath("/dashboard/administracion/usuarios");
    return { success: true };
}
