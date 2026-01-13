import { auth } from "@/core/auth/auth";
import { secureHash } from "@/core/auth/crypto-utils";
import prisma from "@/core/db/prisma";
import type { CreateUserInput, UpdateUserInput } from "../schemas";

export const UserManagementService = {
  /**
   * Crea un usuario y asegura la consistencia de su rol.
   * Implementa una transacción compensatoria: si falla la asignación de rol, borra el usuario.
   */
  async createUserAsAdmin(data: CreateUserInput) {
    let newUserId: string | null = null;
    
    try {
      // Paso 1: Crear identidad base (Better Auth)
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

      // Paso 2: Elevar privilegios (Prisma)
      // Esto asegura que el campo 'input: false' solo se toque aquí
      await prisma.user.update({
        where: { id: newUserId },
        data: {
          role: data.role as any,
          position: data.position as any
        }
      });

      return { success: true, userId: newUserId };

    } catch (error) {
      // Transacción Compensatoria (Rollback manual)
      if (newUserId) {
        await prisma.user.delete({ where: { id: newUserId } }).catch(console.error);
      }
      throw error; // Re-lanzar para que la Action lo maneje
    }
  },

  /**
   * Centraliza la actualización de Admin, incluyendo el hashing manual de password
   */
  async updateUserAsAdmin(id: string, data: UpdateUserInput) {
    const { password, confirmPassword, ...rest } = data;

    // 1. Actualizar campos básicos
    await prisma.user.update({
        where: { id },
        data: {
             ...rest as any
        }
    });

    // 2. Manejar contraseña si existe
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
