import { z } from "zod"

export const sessionStatusEnum = z.enum(["Pendiente", "Asistida", "Cancelada"])

export const createSessionFormSchema = z.object({
  packageId: z.string().uuid(),
  // Date input returns YYYY-MM-DD
  sessionDate: z.string().refine((date) => !isNaN(Date.parse(date)), { message: "Fecha inválida" }),
  // Time input returns HH:mm
  sessionTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Hora inválida"),
  status: sessionStatusEnum,
  notes: z.string().optional(),
})

export type CreateSessionFormValues = z.input<typeof createSessionFormSchema>

export const updateSessionFormSchema = z.object({
  sessionDate: z.string().refine((date) => !isNaN(Date.parse(date)), { message: "Fecha inválida" }),
  sessionTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Hora inválida"),
  status: sessionStatusEnum,
  clientId: z.string().uuid(),
})

export type UpdateSessionFormValues = z.input<typeof updateSessionFormSchema>
