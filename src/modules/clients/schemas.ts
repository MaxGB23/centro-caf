import { z } from "zod";
import type { Client } from "@/core/db/generated/prisma/client";

/**
 * Client Status & Package Enums
 */
export const clientStatusEnum = z.enum(["Activo", "Inactivo"]);
export const packageStatusEnum = z.enum(["Activo", "Terminado"]);
export const packageTypeEnum = z.string();

export type ClientStatus = z.infer<typeof clientStatusEnum>;
export type PackageStatus = z.infer<typeof packageStatusEnum>;
export type PackageType = z.infer<typeof packageTypeEnum>;

/**
 * Client Domain Schema (for tables/lists)
 */
/**
 * Client Domain Type (Readonly DTO for Data Table)
 * Represents the calculated view of a client in the dashboard
 */
export type ClientTableRow = Readonly<{
  id: string;
  name: string;
  age: number;
  pathology: string;
  activePackage: PackageType | null;
  sessionsDisplay: string;
  clientStatus: ClientStatus;
  packageStatus: PackageStatus | null;
  totalDebt: number;
  nextSession: Date | null;
}>;

/**
 * Create Client Schemas
 */
export const createClientFormSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  age: z.coerce
    .number()
    .int("La edad debe ser un número entero")
    .positive("La edad debe ser mayor a 0"),
  pathology: z.string().min(1, "La patología es requerida"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  notes: z.string().optional(),
});

export type CreateClientFormValues = z.input<typeof createClientFormSchema>;

// Action schema (same as form for create, but explicit for consistency)
export const createClientActionSchema = createClientFormSchema;

/**
 * Input type for the Server Action (accepts raw strings for coercion)
 */
export type CreateClientActionInput = z.input<typeof createClientActionSchema>;

/**
 * Validated data type (internal use after safeParse)
 */
export type CreateClientActionValues = z.infer<typeof createClientActionSchema>;

/**
 * Update Client Schemas
 */
export const updateClientFormSchema = createClientFormSchema.extend({
  status: clientStatusEnum,
});

export type UpdateClientFormValues = z.input<typeof updateClientFormSchema>;


// LEGACY - DESPUES DE IMPLEMENTAR PATCH
export const updateClientActionSchema = updateClientFormSchema.extend({
  clientId: z.string().uuid(),
});
// LEGACY - DESPUES DE IMPLEMENTAR PATCH
export type UpdateClientActionInput = z.input<typeof updateClientActionSchema>;
export type UpdateClientActionValues = z.infer<typeof updateClientActionSchema>;


export const patchClientActionSchema = updateClientFormSchema.partial().extend({
  clientId: z.string().uuid(),
  email: z.string().email("Email inválido").optional().nullable().or(z.literal("")).transform((v) => (v === "" ? null : v)),
  phone: z.string().optional().nullable().or(z.literal("")).transform((v) => (v === "" ? null : v)),
  notes: z.string().optional().nullable().transform((v) => (v === "" ? null : v)),
});

export type PatchClientActionInput = z.input<typeof patchClientActionSchema>;
export type PatchClientActionValues = z.infer<typeof patchClientActionSchema>;

/**
 * Delete Client Schema
 */
export const deleteClientActionSchema = z.object({
  clientId: z.string().uuid(),
});

export type DeleteClientActionValues = z.infer<typeof deleteClientActionSchema>;

// --- DOMAIN TYPES ---

/**
 * Prisma Type for Client
 * @description Type alias for the Prisma Client entity.
 * Used in Server Actions return types and component props.
 */
export type ClientPrisma = Client;

