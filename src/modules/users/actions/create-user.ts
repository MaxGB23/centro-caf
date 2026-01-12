"use server";

import prisma from "@/core/db/prisma";
import { validateAdmin } from "@/core/auth/guards";
import { auth } from "@/core/auth/auth";
import { CreateUserInput } from "../schemas";
import { revalidatePath } from "next/cache";

export async function createUser(data: CreateUserInput) {
    try {
        await validateAdmin();
        
        // Using auth.api.signUpEmail to create the user properly hashed
        const res = await auth.api.signUpEmail({
            body: {
                email: data.email,
                password: data.password,
                name: data.name,
            },
            asResponse: false
        });
        
        if (res?.user) {
            await prisma.user.update({
                where: { id: res.user.id },
                data: {
                    role: data.role as any,
                    position: data.position as any
                }
            });
        }
        
        revalidatePath("/dashboard/administracion/usuarios");
        return { success: true };
    } catch (error: any) {
        console.error("Error creating user:", error);
        if (error.code === 'P2002') {
            return { success: false, error: 'USER_ALREADY_EXISTS' };
        }
        // Better auth might throw with body.code or just code
        const code = error.body?.code || error.code || 'FAILED_TO_CREATE_USER';
        return { success: false, error: code };
    }
}
