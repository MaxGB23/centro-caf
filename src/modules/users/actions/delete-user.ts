"use server";

import prisma from "@/core/db/prisma";
import { adminAction } from "@/core/auth/action-utils";
import { revalidatePath } from "next/cache";
import { APP_ERROR_CODES, PRISMA_ERROR_CODES } from "@/core/errors/error-codes";

export async function deleteUser(id: string) {
    try {
        await adminAction(async ({ user }) => {
            if (user.id === id) {
                // Podríamos crear un código específico como CANNOT_DELETE_SELF
                throw new Error("No puedes eliminar tu propia cuenta");
            }
            
            await prisma.user.delete({ where: { id } });
        });
        
        revalidatePath("/dashboard/administracion/usuarios");
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting user:", error);
        
        if (error.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND) {
            return { success: false, error: APP_ERROR_CODES.USER_NOT_FOUND };
        }
        
        return { success: false, error: error.message || APP_ERROR_CODES.FAILED_TO_DELETE_USER };
    }
}
