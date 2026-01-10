"use server";

import prisma from "@/core/db/prisma";
import { validateAdmin } from "@/core/auth/guards";
import { revalidatePath } from "next/cache";
import {
  createPackageDefinitionSchema,
  updatePackageDefinitionSchema,
  CreatePackageDefinitionInput,
  UpdatePackageDefinitionInput,
} from "./schema";

export async function createPackageDefinition(data: CreatePackageDefinitionInput) {
  try {
    await validateAdmin();

    const validated = createPackageDefinitionSchema.parse(data);

    await prisma.packageDefinition.create({
      data: validated,
    });

    revalidatePath("/dashboard/administracion/paquetes");
    return { success: true };
  } catch (error: any) {
    console.error("Error creating package definition:", error);
    if (error.code === "P2002") {
      return { success: false, error: "PACKAGE_ID_ALREADY_EXISTS" };
    }
    return { success: false, error: "FAILED_TO_CREATE_PACKAGE" };
  }
}

export async function updatePackageDefinition(data: UpdatePackageDefinitionInput) {
  try {
    await validateAdmin();

    const validated = updatePackageDefinitionSchema.parse(data);
    const { id, ...updateData } = validated;

    await prisma.packageDefinition.update({
      where: { id },
      data: updateData,
    });

    revalidatePath("/dashboard/administracion/paquetes");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating package definition:", error);
    if (error.code === "P2002") {
      return { success: false, error: "PACKAGE_ID_ALREADY_EXISTS" };
    }
    return { success: false, error: "FAILED_TO_UPDATE_PACKAGE" };
  }
}

export async function deletePackageDefinition(id: string) {
  try {
    await validateAdmin();

    await prisma.packageDefinition.delete({
      where: { id },
    });

    revalidatePath("/dashboard/administracion/paquetes");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting package definition:", error);
    return { success: false, error: "FAILED_TO_DELETE_PACKAGE" };
  }
}
