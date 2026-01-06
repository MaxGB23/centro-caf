"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";

const deletePackageSchema = z.object({
  packageId: z.string().uuid(),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function deletePackage(data: z.infer<typeof deletePackageSchema>) {
  await validateEditorOrAdmin();

  const result = deletePackageSchema.safeParse(data);

  if (!result.success) {
    throw new Error("Datos inválidos");
  }

  try {
    const { packageId } = result.data;

    // Get client ID before deleting for revalidation
    const clientPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      select: { clientId: true },
    });

    if (!clientPackage) {
      throw new Error("Paquete no encontrado");
    }

    await prisma.clientPackage.delete({
      where: { id: packageId },
    });

    revalidatePath(`/dashboard/cliente/${clientPackage.clientId}`, "page");
  } catch (error) {
    console.error("Error deleting package:", error);
    throw new Error("Error al eliminar el paquete");
  }
}
