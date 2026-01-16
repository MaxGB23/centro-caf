"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { mapActionError } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

const createPackageSchema = z.object({
  clientId: z.string().uuid(),
  packageType: z.enum(["S1", "S5", "S10", "S15", "S20"]),
  totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  startDate: z.coerce.date(),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

import { ClientPackage } from "@/core/db/generated/prisma/client";

export async function createPackage(data: z.infer<typeof createPackageSchema>): Promise<ClientPackage> {
  await validateEditorOrAdmin();

  const result = createPackageSchema.safeParse(data);

  if (!result.success) {
    throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);
  }

  try {
    // Primero, marcar todos los paquetes activos existentes como "Terminado"
    await prisma.clientPackage.updateMany({
      where: {
        clientId: result.data.clientId,
        status: "Activo",
      },
      data: {
        status: "Terminado",
      },
    });

    // Ahora crear el nuevo paquete con estatus "Activo"
    const newPackage = await prisma.clientPackage.create({
      data: {
        clientId: result.data.clientId,
        packageType: result.data.packageType,
        totalPrice: result.data.totalPrice,
        startDate: result.data.startDate,
        status: "Activo", // Default status
      },
    });

    revalidatePath(`/dashboard/cliente/${result.data.clientId}`);

    return newPackage;
  } catch (error) {
    throw mapActionError(error);
  }
}
