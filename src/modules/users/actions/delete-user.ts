"use server";

import prisma from "@/core/db/prisma";
import { validateAdmin } from "@/core/auth/guards";
import { revalidatePath } from "next/cache";

export async function deleteUser(id: string) {
    await validateAdmin();
    // Assuming cascade delete or manual checking is handled by prisma or constraints.
    // If Admin tries to delete themselves? Ideally UI prevents it or guard checks id.
    // Basic implementation as requested.
    await prisma.user.delete({ where: { id } });
    revalidatePath("/dashboard/administracion/usuarios");
    return { success: true };
}
