import { auth } from "@/core/auth/auth";
import { validateAdmin } from "@/core/auth/guards";
import { secureHash } from "@/core/auth/crypto-utils";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import type { CreateUserFormValues, UpdateUserFormValues } from "../schemas";
import { getErrorMessage } from "@/core/errors/error-mapping";

export const UserManagementService = {
  /**
   * Creates a user and ensures the consistency of their role.
   * Implements a fallback transaction: if role assignment fails, deletes the user.
   */
  async createUserAsAdmin(data: CreateUserFormValues) {
    let newUserId: string | null = null;

    // Check email uniqueness first for better UX error
    // const existingUser = await prisma.user.findUnique({
    //   where: { email: data.email },
    // });
    // if (existingUser) {
    //   throw new Error(APP_ERROR_CODES.AUTH_USER_ALREADY_EXISTS);
    // }

    try {
      const res = await auth.api.signUpEmail({
        body: {
          email: data.email,
          password: data.password,
          name: data.name,
        },
        asResponse: false,
      });

      if (!res?.user) throw new Error(APP_ERROR_CODES.FAILED_TO_CREATE_USER);
      newUserId = res.user.id;

      //  additional fields 'input: false'
      await prisma.user.update({
        where: { id: newUserId },
        data: {
          role: data.role,
          position: data.position,
        },
      });

      return { success: true, userId: newUserId };
    } catch (error) {
      if (newUserId) {
        await prisma.user
          .delete({ where: { id: newUserId } })
          .catch(console.error);
      }
      throw error;
    }
  },

  async updateUserAsAdmin(id: string, data: UpdateUserFormValues) {
    const { password, role, position, name, email } = data;

    // Check email uniqueness if email is being updated
    if (email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: email,
          id: { not: id }, // Exclude current user
        },
      });

      if (existingUser) {
        throw new Error(APP_ERROR_CODES.AUTH_USER_ALREADY_EXISTS);
      }
    }

    await prisma.user.update({
      where: { id },
      data: {
        name,
        email,
        role,
        position,
      },
    });

    if (password) {
      try {
        // 🧪 TESTING: Para probar el warning en la UI, descomenta la siguiente línea:
        // throw new Error("Simulated password update failure");

        const hashedPassword = await secureHash(password);
        await prisma.account.updateMany({
          where: {
            userId: id,
            providerId: "credential",
          },
          data: {
            password: hashedPassword,
          },
        });

      } catch (error) {
        console.error("Error al actualizar la contraseña:", error);
        // Usuario actualizado exitosamente, pero contraseña falló
        // Retornamos éxito con advertencia específica
        return {
          success: true,
          warning: {
            code: APP_ERROR_CODES.FAILED_TO_UPDATE_PASSWORD_PARTIAL,
            message: getErrorMessage(APP_ERROR_CODES.FAILED_TO_UPDATE_PASSWORD_PARTIAL),
          },
        };
      }
    }

    return { success: true };
  },

  async deleteUserAsAdmin(id: string) {
    const { user } = await validateAdmin();

    if (user.id === id) {
      throw new Error(APP_ERROR_CODES.CANNOT_DELETE_SELF);
    }

    await prisma.user.delete({ where: { id } });
  },
};
