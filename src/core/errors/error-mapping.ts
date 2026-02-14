import { ForbiddenError, UnauthorizedError } from "./custom-errors";
import { APP_ERROR_CODES, PRISMA_ERROR_CODES } from "./error-codes";
import { APP_ERRORS_ES } from "./error-messages";

export interface AppError {
  code: string;
  message: string;
}

/**
 * Helper simple para traducir códigos conocidos a mensajes.
 */
export function getErrorMessage(code: string): string {
  if (code in APP_ERRORS_ES) {
    return APP_ERRORS_ES[code as keyof typeof APP_ERRORS_ES];
  }
  return code;
}

/**
 * Intenta convertir un error desconocido (Prisma, Auth, Custom) en un AppError recuperable.
 * Retorna null si el error no es reconocido y debería ser tratado como fatal.
 */
export function mapToAppError(error: unknown): AppError | null {
  // 1. Error Objects
  if (error instanceof Error) {
    // Custom Guard Errors
    if (error instanceof UnauthorizedError) {
      return {
        code: APP_ERROR_CODES.UNAUTHORIZED,
        message: error.message,
      };
    }

    if (error instanceof ForbiddenError) {
      return {
        code: APP_ERROR_CODES.FORBIDDEN,
        message: error.message,
      };
    }

    const prismaError = error as any; // PrismaErrorLike

    // Prisma Unique Constraint (P2002)
    if (prismaError.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
      return {
        code: APP_ERROR_CODES.UNIQUE_CONSTRAINT,
        message: getErrorMessage(APP_ERROR_CODES.UNIQUE_CONSTRAINT),
      };
    }

    // Prisma Record Not Found (P2025)
    if (prismaError.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND) {
      return {
        code: APP_ERROR_CODES.RECORD_NOT_FOUND,
        message: getErrorMessage(APP_ERROR_CODES.RECORD_NOT_FOUND),
      };
    }

    // Foreign Key Constraint (P2003)
    if (prismaError.code === PRISMA_ERROR_CODES.FOREIGN_KEY_CONSTRAINT_FAILED) {
      return {
        code: APP_ERROR_CODES.FOREIGN_KEY_CONSTRAINT,
        message: getErrorMessage(APP_ERROR_CODES.FOREIGN_KEY_CONSTRAINT),
      };
    }

    // Better-Auth Errors (error.body.code)
    const betterAuthError = error as any;
    if (betterAuthError.body?.code) {
      const code = betterAuthError.body.code;
      return {
        code: code,
        message: getErrorMessage(code),
      };
    }

    // Si el mensaje "suena" a código conocido (ej. validaciones manuales legacy)
    if (error.message in APP_ERRORS_ES) {
      return {
        code: error.message,
        message: APP_ERRORS_ES[error.message as keyof typeof APP_ERRORS_ES],
      };
    }
  }

  // 2. Strings Directos (ej. throw "ERROR_CODE")
  if (typeof error === "string") {
    if (error in APP_ERRORS_ES) {
      return {
        code: error,
        message: APP_ERRORS_ES[error as keyof typeof APP_ERRORS_ES],
      };
    }
    // Fallback para strings desconocidos
    return {
      code: APP_ERROR_CODES.UNKNOWN_ERROR,
      message: error,
    };
  }

  // No reconocido -> Fatal
  return null;
}
