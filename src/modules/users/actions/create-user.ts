"use server";

import { validateAdmin } from "@/core/auth/guards";
import { UserManagementService } from "../services/user-management.service";
import { CreateUserFormValues } from "../schemas";
import { revalidatePath } from "next/cache";
import { handleActionError } from "@/core/errors/handle-action-error";

export async function createUser(data: CreateUserFormValues) {
    await validateAdmin();

    try {
        const user = await UserManagementService.createUserAsAdmin(data);
        revalidatePath("/dashboard/administracion/usuarios");
        return { success: true, data: user };
    } catch (error) {
        return handleActionError(error);
    }
}
