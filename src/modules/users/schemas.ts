import { z } from "zod";
import { passwordSchema } from "@/core/validation";
import type { User } from "@prisma/client";

/**
 * Enums & Constants
 */
export const roleEnum = z.enum(["Admin", "Editor", "Viewer"]);
export const positionEnum = z.enum([
  "Propietario",
  "Fisioterapeuta",
  "Asistente",
  "Secretaria",
  "Secretario",
  "Doctor",
  "Doctora",
  "Desarrollador",
  "Invitado",
  "Otro",
]);

export type Role = z.infer<typeof roleEnum>;
export type Position = z.infer<typeof positionEnum>;

// Arrays for UI Selects
export const ROLES = roleEnum.options;
export const POSITIONS = positionEnum.options;

/**
 * Create User Schemas
 */
export const createUserFormSchema = z
  .object({
    name: z.string().min(1, "El nombre es obligatorio"),
    email: z.email("Email inválido"),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Debes confirmar la contraseña"),
    role: roleEnum,
    position: positionEnum,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export type CreateUserFormValues = z.input<typeof createUserFormSchema>;
// Action input (boundary crossing)
export type CreateUserActionInput = z.input<typeof createUserFormSchema>;
// Validated data (internal)
export type CreateUserActionValues = z.infer<typeof createUserFormSchema>;


/**
 * Update User Schemas
 */
export const updateUserFormSchema = z
  .object({
    // ID removed from Form Schema (UI concern)
    name: z.string().min(1, "El nombre es obligatorio").optional(),
    email: z.email("Email inválido").optional(),
    role: roleEnum.optional(),
    position: positionEnum.optional(),
    password: passwordSchema.optional().or(z.literal("")),
    confirmPassword: z.string().optional().or(z.literal("")),
  })
  .refine(
    (data) => {
      if (data.password && data.password.length > 0) {
        return data.password === data.confirmPassword;
      }
      return true;
    },
    {
      message: "Las contraseñas no coinciden",
      path: ["confirmPassword"],
    },
  );

export type UpdateUserFormValues = z.input<typeof updateUserFormSchema>;

// Action Schema includes ID + Form Data
export const updateUserActionSchema = z.object({
  userId: z.string().uuid().or(z.string()), // UUID preferred, keeping string for flexibility if legacy IDs exist
  data: updateUserFormSchema,
});

// Action input (boundary crossing)
export type UpdateUserActionInput = z.input<typeof updateUserActionSchema>;
// Validated data (internal)
export type UpdateUserActionValues = z.infer<typeof updateUserActionSchema>;

/**
 * Delete User Schemas
 */
export const deleteUserSchema = z.object({
  userId: z.string().min(1, "ID de usuario requerido"),
});

export type DeleteUserActionInput = z.input<typeof deleteUserSchema>;


/**
 * Domain Types
 */
export type UserData = Readonly<{
  id: string;
  name: string;
  email: string;
  role: Role; // Strict Type
  position: Position; // Strict Type
  createdAt: Date;
}>;

/**
 * Prisma Type for User
 * @description Type alias for the Prisma User entity.
 * Currently not used in actions (Better Auth handles user operations),
 * but available for future use in queries or components.
 */
export type UserPrisma = User;

