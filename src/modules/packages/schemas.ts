import { z } from "zod";

export const packageTypeEnum = z.enum(["S1", "S5", "S10", "S15", "S20"]);
export const packageStatusEnum = z.enum(["Activo", "Terminado"]);

export type PackageType = z.infer<typeof packageTypeEnum>;
export type PackageStatus = z.infer<typeof packageStatusEnum>;

export const createPackageFormSchema = z.object({
  packageType: packageTypeEnum,
  totalPrice: z.coerce.number().min(0, "El precio es requerido"),
  startDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
});

export type CreatePackageFormValues = z.input<typeof createPackageFormSchema>;

export const updatePackageFormSchema = z.object({
  packageType: packageTypeEnum,
  totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  status: packageStatusEnum,
});

export type UpdatePackageFormValues = z.input<typeof updatePackageFormSchema>;

export const createPackageActionSchema = createPackageFormSchema.extend({
  clientId: z.string().uuid(),
});

export type CreatePackageActionValues = z.infer<typeof createPackageActionSchema>;

export const updatePackageActionSchema = updatePackageFormSchema.extend({
  packageId: z.string().uuid(),
  clientId: z.string().uuid(),
});

export type UpdatePackageActionValues = z.infer<typeof updatePackageActionSchema>;

export const deletePackageActionSchema = z.object({
  packageId: z.string().uuid(),
  clientId: z.string().uuid(),
});

export type DeletePackageActionValues = z.infer<typeof deletePackageActionSchema>;
