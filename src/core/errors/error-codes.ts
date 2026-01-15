/**
 * Centralized Error Codes
 * 
 * Prisma Error Codes: https://www.prisma.io/docs/reference/api-reference/error-reference
 */

// Prisma Database Error Codes
export const PRISMA_ERROR_CODES = {
  UNIQUE_CONSTRAINT_VIOLATION: 'P2002',
  FOREIGN_KEY_CONSTRAINT_FAILED: 'P2003',
  RECORD_NOT_FOUND: 'P2025',
} as const;

// Application Error Codes
export const APP_ERROR_CODES = {
  // User errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  USER_ALREADY_EXISTS: 'USER_ALREADY_EXISTS',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  CANNOT_DELETE_SELF: 'CANNOT_DELETE_SELF',

  // Package errors
  PACKAGE_CODE_ALREADY_EXISTS: 'PACKAGE_CODE_ALREADY_EXISTS',
  PACKAGE_NOT_FOUND: 'PACKAGE_NOT_FOUND',

  // Client errors
  CLIENT_NOT_FOUND: 'CLIENT_NOT_FOUND',

  // Client Generic
  FAILED_TO_CREATE_CLIENT: 'FAILED_TO_CREATE_CLIENT',
  FAILED_TO_UPDATE_CLIENT: 'FAILED_TO_UPDATE_CLIENT',
  FAILED_TO_DELETE_CLIENT: 'FAILED_TO_DELETE_CLIENT',

  // Generic errors
  FAILED_TO_CREATE_USER: 'FAILED_TO_CREATE_USER',
  FAILED_TO_UPDATE_USER: 'FAILED_TO_UPDATE_USER',
  FAILED_TO_DELETE_USER: 'FAILED_TO_DELETE_USER',
  FAILED_TO_CREATE_PACKAGE: 'FAILED_TO_CREATE_PACKAGE',
  FAILED_TO_UPDATE_PACKAGE: 'FAILED_TO_UPDATE_PACKAGE',
  FAILED_TO_DELETE_PACKAGE: 'FAILED_TO_DELETE_PACKAGE',

  // Payment errors
  PAYMENT_NOT_FOUND: 'PAYMENT_NOT_FOUND',
  FAILED_TO_CREATE_PAYMENT: 'FAILED_TO_CREATE_PAYMENT',
  FAILED_TO_UPDATE_PAYMENT: 'FAILED_TO_UPDATE_PAYMENT',
  FAILED_TO_DELETE_PAYMENT: 'FAILED_TO_DELETE_PAYMENT',

  // Session errors
  SESSION_NOT_FOUND: 'SESSION_NOT_FOUND',
  MAX_SESSIONS_REACHED: 'MAX_SESSIONS_REACHED',
  FAILED_TO_CREATE_SESSION: 'FAILED_TO_CREATE_SESSION',
  FAILED_TO_UPDATE_SESSION: 'FAILED_TO_UPDATE_SESSION',
  FAILED_TO_DELETE_SESSION: 'FAILED_TO_DELETE_SESSION',

} as const;

// Helper type for all error codes
export type AppErrorCode = typeof APP_ERROR_CODES[keyof typeof APP_ERROR_CODES];
export type PrismaErrorCode = typeof PRISMA_ERROR_CODES[keyof typeof PRISMA_ERROR_CODES];

/**
 * Helper to check if error is a Prisma unique constraint violation
 */
export function isPrismaUniqueConstraintError(error: any): boolean {
  return error?.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION;
}

/**
 * Helper to get the field that caused the unique constraint violation
 */
export function getUniqueConstraintField(error: any): string | null {
  if (!isPrismaUniqueConstraintError(error)) return null;
  return error?.meta?.target?.[0] || null;
}
