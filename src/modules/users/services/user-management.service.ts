import { auth } from "@/core/auth/auth";
import { secureHash } from "@/core/auth/crypto-utils";
import prisma from "@/core/db/prisma";
import type { CreateUserFormValues, UpdateUserFormValues } from "../schemas";

export const UserManagementService = {
  /**
   * Creates a user and ensures the consistency of their role.
   * Implements a fallback transaction: if role assignment fails, deletes the user.
   */
  async createUserAsAdmin(data: CreateUserFormValues) {
    let newUserId: string | null = null;

    try {
      const res = await auth.api.signUpEmail({
        body: {
          email: data.email,
          password: data.password,
          name: data.name,
        },
        asResponse: false,
      });

      if (!res?.user) throw new Error("FAILED_TO_CREATE_USER");
      newUserId = res.user.id;

      //  additional fields 'input: false'
      await prisma.user.update({
        where: { id: newUserId },
        data: {
          role: data.role as any,
          position: data.position as any,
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
    const { password, confirmPassword, ...rest } = data;

    await prisma.user.update({
      where: { id },
      data: {
        ...(rest as any),
      },
    });

    if (password) {
      try {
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
        // Retornar éxito parcial con advertencia
        return {
          success: true,
          warning: "FAILED_TO_UPDATE_PASSWORD",
        };
      }
    }

    return { success: true };
  },

  async deleteUserAsAdmin(id: string) {
    const session = await auth.api.getSession({
      headers: await import("next/headers").then((mod) => mod.headers()),
    });

    if (!session?.user) {
      throw new Error("UNAUTHORIZED");
    }

    if (session.user.id === id) {
      throw new Error("CANNOT_DELETE_SELF");
    }

    await prisma.user.delete({ where: { id } });
  },
};
