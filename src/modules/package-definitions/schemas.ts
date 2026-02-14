import { z } from "zod";
import type { PackageDefinition } from "@/core/db/generated/prisma/client";

// --- CREATE ---

export const createPackageDefFormSchema = z.object({
  packageDefId: z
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

export type CreatePackageDefFormValues = z.input<typeof createPackageDefFormSchema>;

export const createPackageDefActionSchema = createPackageDefFormSchema;

export type CreatePackageDefActionInput = z.input<typeof createPackageDefActionSchema>;
export type CreatePackageDefActionValues = z.infer<typeof createPackageDefActionSchema>;

// --- UPDATE ---

export const updatePackageDefFormSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  price: z.coerce
    .number()
    .int("El precio debe ser un número entero")
    .min(0, "El precio debe ser mayor o igual a 0"),
  status: z.enum(["Activo", "Inactivo"]),
  description: z.string().optional(),
});

export type UpdatePackageDefFormValues = z.input<typeof updatePackageDefFormSchema>;

export const updatePackageDefActionSchema = updatePackageDefFormSchema.extend({
  packageDefId: z.string(),
});

export type UpdatePackageDefActionInput = z.input<typeof updatePackageDefActionSchema>;
export type UpdatePackageDefActionValues = z.infer<typeof updatePackageDefActionSchema>;

// --- OTHER ACTIONS ---

export const updatePackageDefStatusSchema = z.object({
  packageDefId: z.string(),
});

export type UpdatePackageDefStatusInput = z.infer<typeof updatePackageDefStatusSchema>;

export const deletePackageDefSchema = z.object({
  packageDefId: z.string(),
});

export type DeletePackageDefInput = z.infer<typeof deletePackageDefSchema>;

// --- DOMAIN TYPES ---

export type PackageDefinitionPrisma = PackageDefinition;
