"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";

const createPackageSchema = z.object({
  clientId: z.string().uuid(),
  packageType: z.string().min(1),
  totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  startDate: z.coerce.date(),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function createPackage(data: z.infer<typeof createPackageSchema>) {
  await validateEditorOrAdmin();

  const result = createPackageSchema.safeParse(data);

  if (!result.success) {
    console.error("Validation error in createPackage:", result.error);
    // Return more specific error for debugging if needed, or keep generic "Datos inválidos" but log it.
    throw new Error("Datos inválidos");
  }

  try {
    // Validar existencia del paquete (Soporte Legacy + Dynamic)
    const { packageType, clientId, totalPrice, startDate } = result.data;
    const legacyPackages = ["S1", "S5", "S10", "S20"];
    
    let totalSessions = 1; // Default
    
    if (!legacyPackages.includes(packageType)) {
      // Paquete dinámico: obtener sesiones de la DB
      const packageDef = await prisma.packageDefinition.findUnique({
        where: { id: packageType },
        select: { sessions: true },
      });

      if (!packageDef) {
        throw new Error("El paquete seleccionado no existe o no es válido");
      }
      
      totalSessions = packageDef.sessions;
    } else {
      // Paquete legacy: extraer número de sesiones del ID (S1 -> 1, S5 -> 5, etc.)
      const sessionsMatch = packageType.match(/\d+/);
      if (sessionsMatch) {
        totalSessions = parseInt(sessionsMatch[0], 10);
      }
    }

    // Primero, marcar todos los paquetes activos existentes como "Terminado"
    await prisma.clientPackage.updateMany({
      where: {
        clientId: clientId,
        status: "Activo",
      },
      data: {
        status: "Terminado",
      },
    });

    // Ahora crear el nuevo paquete con estatus "Activo"
    const newPackage = await prisma.clientPackage.create({
      data: {
        clientId,
        packageType,
        totalPrice,
        totalSessions,
        startDate,
        status: "Activo", // Default status
      },
    });

    revalidatePath(`/dashboard/cliente/${clientId}`);
    
    return newPackage;
  } catch (error: any) {
    console.error("Error creating package:", error);
    // Preserve the specific error message if it's one we threw
    if (error.message === "El paquete seleccionado no existe o no es válido") {
      throw error;
    }
    throw new Error("Error al crear el paquete");
  }
}
