"use server";

import prisma from "@/core/db/prisma";
import { revalidatePath } from "next/cache";
import { handleActionError } from "@/core/errors/handle-action-error";
import { ActionResult } from "@/types";

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deleteClient(id: string): Promise<ActionResult<void>> {
  await validateEditorOrAdmin();

  try {
    await prisma.client.delete({
      where: { id },
    });

    revalidatePath("/dashboard", "page");
    return { success: true, data: undefined };
  } catch (error) {
    return handleActionError(error);
  }
}
