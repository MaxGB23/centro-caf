import { z } from "zod";

export const createPackageDefinitionSchema = z.object({
  id: z.string().min(1, "El ID es obligatorio").regex(/^[A-Z0-9]+$/, "El ID debe contener solo letras mayúsculas y números"),
  name: z.string().min(1, "El nombre es obligatorio"),
  price: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  sessions: z.coerce.number().min(1, "El número de sesiones debe ser mayor o igual a 1"),
  isActive: z.boolean().default(true),
});

export const updatePackageDefinitionSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "El nombre es obligatorio"),
  price: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  sessions: z.coerce.number().min(1, "El número de sesiones debe ser mayor o igual a 1"),
  isActive: z.boolean(),
});

export type CreatePackageDefinitionInput = z.infer<typeof createPackageDefinitionSchema>;
export type UpdatePackageDefinitionInput = z.infer<typeof updatePackageDefinitionSchema>;
