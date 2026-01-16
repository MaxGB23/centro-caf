"use server";

import { validateAdmin } from "@/core/auth/guards";
import { UserManagementService } from "../services/user-management.service";
import { CreateUserInput } from "../schemas";
import { revalidatePath } from "next/cache";
import { PRISMA_ERROR_CODES, APP_ERROR_CODES } from "@/core/errors/error-codes";
import { mapActionError } from "@/core/errors/error-mapping";

export async function createUser(data: CreateUserInput) {
    await validateAdmin();

    try {
        await UserManagementService.createUserAsAdmin(data);
    } catch (error) {
        throw mapActionError(error);
    }

    revalidatePath("/dashboard/administracion/usuarios");
    return { success: true };
}
