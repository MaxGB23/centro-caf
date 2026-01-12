"use server";

import prisma from "@/core/db/prisma";
import { validateAdmin } from "@/core/auth/guards";
import { UpdateUserInput } from "../schemas";
import { revalidatePath } from "next/cache";
import { hashPassword } from "better-auth/crypto";

export async function updateUser(data: UpdateUserInput) {
    try {
        await validateAdmin();
        const { id, password, confirmPassword, ...rest } = data;
        
        await prisma.user.update({
            where: { id },
            data: {
                ...rest as any
            }
        });
        
        if (password) {
            try {
                const hashedPassword = await hashPassword(password);
                await prisma.account.updateMany({
                    where: { 
                        userId: id,
                        providerId: "credential" 
                    },
                    data: {
                        password: hashedPassword
                    }
                });
            } catch (error) {
                console.error("Error al actualizar la contraseña:", error);
                // We don't fail the whole update if password fails, but we log it.
            } 
        }
        
        revalidatePath("/dashboard/administracion/usuarios");
        return { success: true };
    } catch (error: any) {
        console.error("Error updating user:", error);
        if (error.code === 'P2002') {
             return { success: false, error: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' };
        }
        return { success: false, error: 'FAILED_TO_UPDATE_USER' };
    }
}
