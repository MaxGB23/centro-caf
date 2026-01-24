import type { ActionResult } from "@/types";
import { mapToAppError } from "./error-mapping";

/**
 * Función central de manejo de errores para Server Actions.
 * - Loggea el error original.
 * - Clasifica si es recuperable usando mapToAppError.
 * - Si es recuperable -> Retorna ActionResult con mensaje traducido.
 * - Si es fatal o desconocido -> LANZA (throw) el error para que lo maneje el Error Boundary.
 */
export function handleActionError(error: unknown): ActionResult<never> {
  // 1. Loggea siempre el error técnico completo
  console.error("[ActionError]", error);

  // 2. Intenta mapear a un error de dominio conocido (Delegación)
  const appError = mapToAppError(error);

  if (appError) {
    return {
      success: false,
      error: appError.message,
      code: appError.code,
    };
  }

  // 3. Fallback crítico: Si no sabemos qué es, asumimos que es un bug o fallo fatal.
  throw error;
}
