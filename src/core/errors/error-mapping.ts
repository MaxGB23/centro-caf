import { APP_ERRORS_ES } from "./app-errors";
import { AUTH_ERRORS_ES } from "@/core/auth/auth-errors";
import { PRISMA_ERROR_CODES } from "./error-codes";

/**
 * Tries to translate an error code or message into a user-friendly Spanish string.
 * Checks APP_ERRORS and AUTH_ERRORS.
 */
export function getErrorMessage(codeOrMessage: string): string {
  if (!codeOrMessage) return APP_ERRORS_ES.UNKNOWN_ERROR;

  // Check App Errors
  if (codeOrMessage in APP_ERRORS_ES) {
    return APP_ERRORS_ES[codeOrMessage as keyof typeof APP_ERRORS_ES];
  }

  // Check Auth Errors
  if (codeOrMessage in AUTH_ERRORS_ES) {
    return AUTH_ERRORS_ES[codeOrMessage as keyof typeof AUTH_ERRORS_ES];
  }

  // Fallback: Return the original string (allows simple custom messages like "Monto inválido")
  return codeOrMessage;
}

/**
 * Normalized Error Mapper for Server Actions.
 * Catches unknown errors, Prisma errors, etc., and returns a standardized Error object
 * with a translated message.
 * 
 * Usage in Actions:
 * } catch (error) {
 *   throw mapActionError(error);
 * }
 */
interface PrismaErrorLike extends Error {
  code?: string;
  meta?: Record<string, unknown>;
}

export function mapActionError(error: unknown): Error {
  // 1. Handle Error Objects
  if (error instanceof Error) {
    const prismaError = error as PrismaErrorLike;
    // Check if it's already a translated message (or a known code)
    const message = error.message;

    // Prisma Unique Constraint (P2002) - Global Fallback
    // Ideally, actions should catch this specifically to give better context (e.g. "Email already taken"),
    // but this serves as a safety net.
    if (prismaError.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
      return new Error("Ya existe un registro con estos datos.");
    }

    // Prisma Record Not Found (P2025)
    if (prismaError.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND) {
      return new Error("El registro solicitado no existe.");
    }

    // Foreign key constraint violation (P2003)
    if (prismaError.code === PRISMA_ERROR_CODES.FOREIGN_KEY_CONSTRAINT_FAILED) {
      return new Error("El registro no puede ser eliminado porque tiene registros relacionados.");
    }

    // Better-Auth errors (tienen estructura error.body.code)
    const betterAuthError = error as any;
    if (betterAuthError.body?.code) {
      return new Error(getErrorMessage(betterAuthError.body.code));
    }

    // Translate standard codes
    return new Error(getErrorMessage(message));
  }

  // 2. Handle Strings
  if (typeof error === "string") {
    return new Error(getErrorMessage(error));
  }

  // 3. Fallback for unknown objects
  console.error("Unknown Action Error:", error);
  return new Error(APP_ERRORS_ES.UNKNOWN_ERROR);
}
