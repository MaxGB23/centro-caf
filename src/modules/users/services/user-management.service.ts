import { auth } from "@/core/auth/auth";
import { secureHash } from "@/core/auth/crypto-utils";
import prisma from "@/core/db/prisma";
import type { CreateUserInput, UpdateUserInput } from "../schemas";

export const UserManagementService = {
  /**
   * Creates a user and ensures the consistency of their role.
   * Implements a fallback transaction: if role assignment fails, deletes the user.
   */
  async createUserAsAdmin(data: CreateUserInput) {
    let newUserId: string | null = null;

    try {
      const res = await auth.api.signUpEmail({
        body: {
          email: data.email,
          password: data.password,
          name: data.name,
        },
        asResponse: false
      });

      if (!res?.user) throw new Error("FAILED_TO_CREATE_USER");
      newUserId = res.user.id;

      //  additional fields 'input: false' 
      await prisma.user.update({
        where: { id: newUserId },
        data: {
          role: data.role as any,
          position: data.position as any
        }
      });

      return { success: true, userId: newUserId };

    } catch (error) {
      if (newUserId) {
        await prisma.user.delete({ where: { id: newUserId } }).catch(console.error);
      }
      throw error;
    }
  },

  async updateUserAsAdmin(id: string, data: UpdateUserInput) {
    const { password, confirmPassword, ...rest } = data;

    await prisma.user.update({
      where: { id },
      data: {
        ...rest as any
      }
    });

    // const pass = await auth.api.updateUser({

    // });


    if (password) {
      try {
        const hashedPassword = await secureHash(password);
        await prisma.account.updateMany({
          where: {
            userId: id,
            providerId: "credential"
          },
          data: {
            password: hashedPassword
          }
        });
      } catch (error) {
        console.error("Error al actualizar la contraseña:", error);
        // Retornar éxito parcial con advertencia
        return {
          success: true,
          warning: "FAILED_TO_UPDATE_PASSWORD"
        };
      }
    }

    return { success: true };
  }
};
