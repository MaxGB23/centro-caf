"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";

const updatePackageSchema = z.object({
  packageId: z.string().uuid(),
  clientId: z.string().uuid(),
  packageType: z.string().min(1),
  totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  status: z.enum(["Activo", "Terminado"]),//Always Activo and Terminado, dont change it
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function updatePackage(data: z.infer<typeof updatePackageSchema>) {
  await validateEditorOrAdmin();

  const result = updatePackageSchema.safeParse(data);

  if (!result.success) {
    console.error("Validation error in updatePackage:", result.error);
    throw new Error("Datos inválidos");
  }

  try {
    const { packageId, clientId, packageType, totalPrice, status } = result.data;

    // Validar existencia del paquete (Soporte Legacy + Dynamic)
    const legacyPackages = ["S1", "S5", "S10", "S20"];
    
    if (!legacyPackages.includes(packageType)) {
      const packageExists = await prisma.packageDefinition.findUnique({
        where: { id: packageType },
      });

      if (!packageExists) {
        throw new Error("El paquete seleccionado no existe o no es válido");
      }
    }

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
  } catch (error: any) {
    console.error("Error updating package:", error);
    if (error.message === "El paquete seleccionado no existe o no es válido") {
      throw error;
    }
    throw new Error("Error al actualizar el paquete");
  }
}
