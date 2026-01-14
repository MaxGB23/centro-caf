"use server";

import prisma from "@/core/db/prisma";
import { adminAction } from "@/core/auth/action-utils";
import { revalidatePath } from "next/cache";
import { APP_ERROR_CODES, PRISMA_ERROR_CODES } from "@/core/errors/error-codes";

export async function deleteUser(id: string) {
    await adminAction(async ({ user }) => {
        if (user.id === id) {
            throw new Error(APP_ERROR_CODES.CANNOT_DELETE_SELF);
        }
        
        try {            
            await prisma.user.delete({ where: { id } });
        } catch (error: any) {
            if (error.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND) {
                throw new Error(APP_ERROR_CODES.USER_NOT_FOUND);
            }
            throw error;
        }
    });
    
    revalidatePath("/dashboard/administracion/usuarios");
}
