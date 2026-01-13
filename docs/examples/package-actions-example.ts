// /**
//  * Ejemplo de Server Action para Paquetes usando códigos centralizados
//  * 
//  * Este archivo es un EJEMPLO de cómo implementar las actions de paquetes
//  * cuando crees el módulo de administración de paquetes.
//  */

// "use server";

// import { revalidatePath } from "next/cache";
// import prisma from "@/core/db/prisma";
// import { adminAction } from "@/core/auth/action-utils";
// import { PRISMA_ERROR_CODES, APP_ERROR_CODES, getUniqueConstraintField } from "@/core/errors/error-codes";

// // Ejemplo de tipo (ajustar según tu schema)
// type CreatePackageInput = {
//   id: string;        // Código del paquete (unique)
//   name: string;
//   price: number;
//   sessions: number;
// };

// export async function createPackage(data: CreatePackageInput) {
//     try {
//         await adminAction(async () => {
//             await prisma.packageDefinition.create({
//                 data: {
//                     id: data.id,
//                     name: data.name,
//                     price: data.price,
//                     sessions: data.sessions,
//                 }
//             });
//         });
        
//         revalidatePath("/dashboard/administracion/paquetes");
//         return { success: true };
        
//     } catch (error: any) {
//         console.error("Error creating package:", error);
        
//         // Prisma unique constraint violation (código duplicado)
//         if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
//             const field = getUniqueConstraintField(error);
            
//             // Si el campo es 'id', es el código del paquete
//             if (field === 'id') {
//                 return { success: false, error: APP_ERROR_CODES.PACKAGE_CODE_ALREADY_EXISTS };
//             }
            
//             // Otro campo único (si existiera)
//             return { success: false, error: 'UNIQUE_CONSTRAINT_VIOLATION' };
//         }
        
//         // Error genérico
//         return { success: false, error: APP_ERROR_CODES.FAILED_TO_CREATE_PACKAGE };
//     }
// }

// export async function updatePackage(id: string, data: Partial<CreatePackageInput>) {
//     try {
//         await adminAction(async () => {
//             await prisma.packageDefinition.update({
//                 where: { id },
//                 data,
//             });
//         });
        
//         revalidatePath("/dashboard/administracion/paquetes");
//         return { success: true };
        
//     } catch (error: any) {
//         console.error("Error updating package:", error);
        
//         // Paquete no encontrado
//         if (error.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND) {
//             return { success: false, error: APP_ERROR_CODES.PACKAGE_NOT_FOUND };
//         }
        
//         // Código duplicado (si se intenta cambiar a uno existente)
//         if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
//             return { success: false, error: APP_ERROR_CODES.PACKAGE_CODE_ALREADY_EXISTS };
//         }
        
//         return { success: false, error: APP_ERROR_CODES.FAILED_TO_UPDATE_PACKAGE };
//     }
// }

// export async function deletePackage(id: string) {
//     try {
//         await adminAction(async () => {
//             await prisma.packageDefinition.delete({
//                 where: { id },
//             });
//         });
        
//         revalidatePath("/dashboard/administracion/paquetes");
//         return { success: true };
        
//     } catch (error: any) {
//         console.error("Error deleting package:", error);
        
//         // Paquete no encontrado
//         if (error.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND) {
//             return { success: false, error: APP_ERROR_CODES.PACKAGE_NOT_FOUND };
//         }
        
//         // Foreign key constraint (paquete en uso)
//         if (error.code === PRISMA_ERROR_CODES.FOREIGN_KEY_CONSTRAINT_FAILED) {
//             return { success: false, error: 'PACKAGE_IN_USE' };
//         }
        
//         return { success: false, error: APP_ERROR_CODES.FAILED_TO_DELETE_PACKAGE };
//     }
// }
