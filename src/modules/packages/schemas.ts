
import { z } from "zod"

export const packageTypeEnum = z.enum(["S1", "S5", "S10", "S15", "S20"])
export const packageStatusEnum = z.enum(["Activo", "Terminado"])

export const createPackageFormSchema = z.object({
  clientId: z.string().uuid(),
  packageType: packageTypeEnum,
  totalPrice: z.coerce.number().min(0, "El precio es requerido"),
  startDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
})

export type CreatePackageFormValues = z.input<typeof createPackageFormSchema>

export const editPackageFormSchema = z.object({
  packageType: packageTypeEnum,
  totalPrice: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  status: packageStatusEnum,
})

export type EditPackageFormValues = z.input<typeof editPackageFormSchema>
