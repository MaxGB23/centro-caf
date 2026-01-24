import { z } from "zod";
import { passwordSchema } from "@/core/validation";

export const roleEnum = z.enum(["Admin", "Editor", "Viewer"]);
export const positionEnum = z.enum([
  "Fisioterapeuta",
  "Secretaria",
  "Secretario",
  "Otro",
]);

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

export const updateUserFormSchema = z
  .object({
    id: z.string(),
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

export type CreateUserFormValues = z.input<typeof createUserFormSchema>;
export type UpdateUserFormValues = z.input<typeof updateUserFormSchema>;

// Define shape of User data used in functionality
export type UserData = {
  id: string;
  name: string;
  email: string;
  role: string;
  position: string;
  createdAt: Date;
};
