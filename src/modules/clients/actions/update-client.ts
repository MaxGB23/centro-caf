"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/core/db/prisma";
import { z } from "zod";
import { mapActionError } from "@/core/errors/error-mapping";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";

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

import { Client } from "@/core/db/generated/prisma/client";

export async function updateClient(data: z.infer<typeof updateClientSchema>): Promise<Client> {
  await validateEditorOrAdmin();

  const result = updateClientSchema.safeParse(data);

  if (!result.success) {
    throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);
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
    throw mapActionError(error);
  }
}
