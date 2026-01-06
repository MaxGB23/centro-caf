"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";

const updateClientSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, "El nombre es requerido"),
  age: z.coerce.number().min(1, "La edad es requerida"),
  patologia: z.string().min(1, "La patología es requerida"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  status: z.enum(["Activo", "Inactivo"]),
});

import { validateEditorOrAdmin } from "@/core/auth/guards";

export async function updateClient(data: z.infer<typeof updateClientSchema>) {
  await validateEditorOrAdmin();

  const result = updateClientSchema.safeParse(data);

  if (!result.success) {
    throw new Error("Datos inválidos");
  }

  try {
    const { id, name, age, patologia, email, phone, notes, status } = result.data;

    const client = await prisma.client.update({
      where: { id },
      data: {
        name,
        age,
        pathology: patologia,
        email: email || null,
        phone: phone || null,
        notes: notes || null,
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${id}`);
    
    return client;
  } catch (error) {
    console.error("Error updating client:", error);
    throw new Error("Error al actualizar el cliente");
  }
}
