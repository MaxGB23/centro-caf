import { z } from "zod";

export const createPackageDefSchema = z.object({
  id: z
    .string()
    .min(1, "El ID es requerido")
    .regex(/^[a-zA-Z0-9-]+$/, "Solo letras, números y guiones"),
  name: z.string().min(1, "El nombre es requerido"),
  sessions: z.coerce
    .number()
    .int("El número debe ser un número entero")
    .positive("El número debe ser mayor a 0"),
  price: z.coerce
    .number()
    .int("El precio debe ser un número entero")
    .min(0, "El precio debe ser mayor o igual a 0"),
  description: z.string().optional(),
});

export const updatePackageDefSchema = z.object({
  packageDefId: z.string(),
  name: z.string().min(1, "El nombre es requerido"),
  sessions: z.coerce
    .number()
    .int("El número debe ser un número entero")
    .positive("El número debe ser mayor a 0"),
  price: z.coerce
    .number()
    .int("El precio debe ser un número entero")
    .min(0, "El precio debe ser mayor o igual a 0"),
  status: z.enum(["Activo", "Inactivo"]),
  description: z.string().optional(),
});

export type CreatePackageDefInput = z.infer<typeof createPackageDefSchema>;
export type UpdatePackageDefInput = z.infer<typeof updatePackageDefSchema>;

export const updatePackageDefStatusSchema = z.object({
  packageDefId: z.string(),
});

export type UpdatePackageDefStatusInput = z.infer<typeof updatePackageDefStatusSchema>;

export const deletePackageDefSchema = z.object({
  packageDefId: z.string(),
});

export type DeletePackageDefInput = z.infer<typeof deletePackageDefSchema>;
import type { PackageDefinition } from "@/core/db/generated/prisma/client";

export type PackageDef = PackageDefinition;
