import { z } from "zod";

export const createPackageDefSchema = z.object({
  id: z
    .string()
    .min(1, "El ID es requerido")
    .regex(/^[a-zA-Z0-9-]+$/, "Solo letras, números y guiones"),
  name: z.string().min(1, "El nombre es requerido"),
  sessions: z.coerce.number().int().positive("Debe ser mayor a 0"),
  price: z.coerce.number().min(0, "El precio no puede ser negativo"),
  description: z.string().optional(),
});

export const updatePackageDefSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "El nombre es requerido"),
  price: z.coerce.number().min(0, "El precio no puede ser negativo"),
  status: z.enum(["Activo", "Inactivo"]),
  description: z.string().optional(),
});

export type CreatePackageDefInput = z.infer<typeof createPackageDefSchema>;
export type UpdatePackageDefInput = z.infer<typeof updatePackageDefSchema>;

export const togglePackageDefSchema = z.object({
  id: z.string(),
});

export type TogglePackageDefInput = z.infer<typeof togglePackageDefSchema>;

export const deletePackageDefSchema = z.object({
  id: z.string(),
});

export type DeletePackageDefInput = z.infer<typeof deletePackageDefSchema>;
import type { PackageDefinition } from "@/core/db/generated/prisma/client";

export type PackageDef = PackageDefinition;
