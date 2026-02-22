import { z } from "zod";
import type { SessionRecord } from "@prisma/client";

export const sessionStatusEnum = z.enum(["Pendiente", "Asistida", "Cancelada"]);
export type SessionStatus = z.infer<typeof sessionStatusEnum>;

export const createSessionFormSchema = z.object({
  packageId: z.string().uuid(),
  // Date input returns YYYY-MM-DD
  sessionDate: z
    .string()
    .refine((date) => !isNaN(Date.parse(date)), { message: "Fecha inválida" }),
  // Time input returns HH:mm
  sessionTime: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Hora inválida"),
  status: sessionStatusEnum,
  notes: z.string().optional(),
  skipWarningCodes: z.array(z.string()).optional(),
});

export type CreateSessionFormValues = z.input<typeof createSessionFormSchema>;

/** Type for Server Action param (boundary crossing) */
export type CreateSessionActionInput = z.input<typeof createSessionFormSchema>;
/** Type for validated data (internal use) */
export type CreateSessionActionValues = z.infer<typeof createSessionFormSchema>;


export const updateSessionFormSchema = z.object({
  sessionDate: z
    .string()
    .refine((date) => !isNaN(Date.parse(date)), { message: "Fecha inválida" }),
  sessionTime: z
    .string()
    .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Hora inválida"),
  status: sessionStatusEnum,
  skipWarningCodes: z.array(z.string()).optional(),
  // clientId removido - se obtiene de DB en la action
});

export type UpdateSessionFormValues = z.input<typeof updateSessionFormSchema>;

export const updateSessionActionSchema = updateSessionFormSchema.extend({
  sessionId: z.string().uuid(),
  // clientId removido - se obtiene de DB en la action
});

/** Type for Server Action param (boundary crossing) */
export type UpdateSessionActionInput = z.input<typeof updateSessionActionSchema>;
/** Type for validated data (internal use) */
export type UpdateSessionActionValues = z.infer<typeof updateSessionActionSchema>;

export const deleteSessionActionSchema = z.object({
  sessionId: z.string().uuid(),
  // clientId removido - se obtiene de DB en la action
});

export type DeleteSessionActionValues = z.infer<typeof deleteSessionActionSchema>;

export const updateSessionStatusSchema = z.object({
  sessionId: z.string().uuid(),
  status: z.enum(["Asistida", "Cancelada"]),
});

export type UpdateSessionStatusInput = z.infer<typeof updateSessionStatusSchema>;

// --- DOMAIN TYPES ---

/**
 * Prisma Type for Session
 * @description Type alias for the Prisma SessionRecord entity.
 * Used in Server Actions return types and component props.
 */
export type SessionPrisma = SessionRecord;

