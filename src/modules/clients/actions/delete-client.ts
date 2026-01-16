"use server";

import prisma from "@/core/db/prisma";
import { revalidatePath } from "next/cache";
import { mapActionError } from "@/core/errors/error-mapping";

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deleteClient(id: string): Promise<void> {
  await validateEditorOrAdmin();

  try {
    await prisma.client.delete({
      where: { id },
    });

    revalidatePath("/dashboard", "page");
  } catch (error) {
    throw mapActionError(error);
  }
}
