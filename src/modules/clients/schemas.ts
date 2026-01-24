import { z } from "zod";

export const clientSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  edad: z.number(),
  pathology: z.string(),
  paqueteActivo: z.enum(["S1", "S5", "S10", "S15", "S20"]).nullable(),
  sesiones: z.string(),
  estatusCliente: z.enum(["Activo", "Inactivo"]),
  estatusPaquete: z.enum(["Activo", "Terminado"]).nullable(),
  adeudo: z.number(),
  siguienteSesion: z.date().nullable(),
});

export type Client = z.infer<typeof clientSchema>;

export const createClientFormSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  age: z.coerce.number().min(1, "La edad es requerida"),
  pathology: z.string().min(1, "La patología es requerida"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  notes: z.string().optional(),
});

export type CreateClientFormValues = z.input<typeof createClientFormSchema>;

export type CreateClientActionValues = z.infer<typeof createClientFormSchema>;

export const updateClientFormSchema = createClientFormSchema.extend({
  status: z.enum(["Activo", "Inactivo"]),
});

export type UpdateClientFormValues = z.input<typeof updateClientFormSchema>;

export const updateClientActionSchema = updateClientFormSchema.extend({
  id: z.string().uuid(),
});

export type UpdateClientActionValues = z.infer<typeof updateClientActionSchema>;

export const deleteClientActionSchema = z.object({
  id: z.string().uuid(),
});

export type DeleteClientActionValues = z.infer<typeof deleteClientActionSchema>;
