import { z } from "zod";

export const clientSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number(),
  pathology: z.string(),
  activePackage: z.enum(["S1", "S5", "S10", "S15", "S20"]).nullable(),
  sessionsDisplay: z.string(),
  clientStatus: z.enum(["Activo", "Inactivo"]),
  packageStatus: z.enum(["Activo", "Terminado"]).nullable(),
  totalDebt: z.number(),
  nextSession: z.date().nullable(),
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


// LEGACY - DESPUES DE IMPLEMENTAR PATCH
export const updateClientActionSchema = updateClientFormSchema.extend({
  clientId: z.string().uuid(),
});
// LEGACY - DESPUES DE IMPLEMENTAR PATCH
export type UpdateClientActionValues = z.infer<typeof updateClientActionSchema>;


export const patchClientActionSchema = updateClientFormSchema.partial().extend({
  clientId: z.string().uuid(),
  email: z.string().email("Email inválido").optional().nullable().or(z.literal("")).transform((v) => (v === "" ? null : v)),
  phone: z.string().optional().nullable().or(z.literal("")).transform((v) => (v === "" ? null : v)),
  notes: z.string().optional().nullable().transform((v) => (v === "" ? null : v)),
});

export type PatchClientActionInput = z.input<typeof patchClientActionSchema>;
export type PatchClientActionValues = z.infer<typeof patchClientActionSchema>;

export const deleteClientActionSchema = z.object({
  clientId: z.string().uuid(),
});

export type DeleteClientActionValues = z.infer<typeof deleteClientActionSchema>;
