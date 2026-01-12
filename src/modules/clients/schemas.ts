
import { z } from "zod"

export const clientSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  edad: z.number(),
  patologia: z.string(),
  paqueteActivo: z.enum(["S1", "S5", "S10", "S15", "S20"]).nullable(),
  sesiones: z.string(),
  estatusCliente: z.enum(["Activo", "Inactivo"]),
  estatusPaquete: z.enum(["Activo", "Terminado"]).nullable(),
  adeudo: z.number(),
  siguienteSesion: z.date().nullable(),
})

export type Client = z.infer<typeof clientSchema>

export const clientFormSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  age: z.coerce.number().min(1, "La edad es requerida"),
  phone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  pathology: z.string().min(1, "La patología es requerida"),
  notes: z.string().optional(),
})

export type ClientFormValues = z.input<typeof clientFormSchema>
