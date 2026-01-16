"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { mapActionError } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

const updatePackageSchema = z.object({
  packageId: z.string().uuid(),
  clientId: z.string().uuid(),
  packageType: z.enum(["S1", "S5", "S10", "S15", "S20"]),
  totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  status: z.enum(["Activo", "Terminado"]),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

import { ClientPackage } from "@/core/db/generated/prisma/client";

export async function updatePackage(data: z.infer<typeof updatePackageSchema>): Promise<ClientPackage> {
  await validateEditorOrAdmin();

  const result = updatePackageSchema.safeParse(data);

  if (!result.success) {
    throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);
  }

  try {
    const { packageId, clientId, packageType, totalPrice, status } = result.data;

    // Si el nuevo estatus es "Activo", marcar todos los demás paquetes activos como "Terminado"
    if (status === "Activo") {
      await prisma.clientPackage.updateMany({
        where: {
          clientId: clientId,
          status: "Activo",
          id: { not: packageId }, // Excluir el paquete que estamos actualizando
        },
        data: {
          status: "Terminado",
        },
      });
    }

    const updatedPackage = await prisma.clientPackage.update({
      where: { id: packageId },
      data: {
        packageType,
        totalPrice,
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`);

    return updatedPackage;
  } catch (error) {
    throw mapActionError(error);
  }
}
