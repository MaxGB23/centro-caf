import { z } from "zod";
import type { ClientPackage } from "@/core/db/generated/prisma/client";

/**
 *  Package Type Enum and Status Enum
 *  @description Enum for package types and status
 */
export const packageTypeEnum = z.string().min(1, "Debe seleccionar un paquete");
export const packageStatusEnum = z.enum(["Activo", "Terminado"]);
export type PackageType = z.infer<typeof packageTypeEnum>;
export type PackageStatus = z.infer<typeof packageStatusEnum>;

/**
 *  Create Package Schema
 *  @description Schema for creating a package
 */
export const createPackageFormSchema = z.object({
  packageType: packageTypeEnum,
  totalPrice: z.coerce
    .number()
    .int("El precio debe ser un número entero")
    .min(0, "El precio debe ser mayor o igual a 0"),
  startDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
});
export const createPackageActionSchema = createPackageFormSchema.extend({
  clientId: z.string().uuid(),
});
export type CreatePackageFormValues = z.input<typeof createPackageFormSchema>;

/** Type for Server Action param (raw input) */
export type CreatePackageActionInput = z.input<typeof createPackageActionSchema>;
/** Type for validated data (internal use) */
export type CreatePackageActionValues = z.infer<typeof createPackageActionSchema>;


/**
 *  Update Package Schema
 *  @description Schema for updating a package
 */
export const updatePackageFormSchema = z.object({
  packageType: packageTypeEnum,
  totalPrice: z.coerce
    .number()
    .int("El precio debe ser un número entero")
    .min(0, "El precio debe ser mayor o igual a 0"),
  status: packageStatusEnum,
  startDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
});

export type UpdatePackageFormValues = z.input<typeof updatePackageFormSchema>;

export const updatePackageActionSchema = updatePackageFormSchema.extend({
  packageId: z.string().uuid(),
});

/** Type for Server Action param (raw input) */
export type UpdatePackageActionInput = z.input<typeof updatePackageActionSchema>;
/** Type for validated data (internal use) */
export type UpdatePackageActionValues = z.infer<typeof updatePackageActionSchema>;



/**
 *  Delete Package Schema
 *  @description Schema for deleting a package
 */
export const deletePackageActionSchema = z.object({
  packageId: z.string().uuid(),
});

export type DeletePackageActionValues = z.infer<typeof deletePackageActionSchema>;

/**
 *  Terminate Package Schema
 *  @description Schema for terminating a package (setting status to "Terminado")
 */
export const terminatePackageActionSchema = z.object({
  packageId: z.string().uuid(),
});

export type TerminatePackageActionValues = z.infer<typeof terminatePackageActionSchema>;

// --- DOMAIN TYPES ---

/**
 * Prisma Type for ClientPackage
 * @description Type alias for the Prisma ClientPackage entity.
 * Used in Server Actions return types and component props.
 */
export type PackagePrisma = ClientPackage;

