export const APP_ERRORS_ES = {
  // Generic
  UNKNOWN_ERROR: "Ha ocurrido un error inesperado",
  VALIDATION_ERROR: "Un campo contiene información no permitida, por favor revisa con cuidado",

  // User
  USER_ALREADY_EXISTS: "El usuario ya existe",
  USER_NOT_FOUND: "Usuario no encontrado",
  CANNOT_DELETE_SELF: "No puedes eliminar tu propia cuenta",
  FAILED_TO_CREATE_USER: "No se pudo crear el usuario",
  FAILED_TO_UPDATE_USER: "No se pudo actualizar el usuario",
  FAILED_TO_DELETE_USER: "No se pudo eliminar el usuario",

  // Package
  PACKAGE_CODE_ALREADY_EXISTS: "Este código de paquete ya existe",
  PACKAGE_NOT_FOUND: "Paquete no encontrado",
  FAILED_TO_CREATE_PACKAGE: "No se pudo crear el paquete",
  FAILED_TO_UPDATE_PACKAGE: "No se pudo actualizar el paquete",
  FAILED_TO_DELETE_PACKAGE: "No se pudo eliminar el paquete",

  // Client
  CLIENT_NOT_FOUND: "Cliente no encontrado",
  FAILED_TO_CREATE_CLIENT: "No se pudo crear el cliente",
  FAILED_TO_UPDATE_CLIENT: "No se pudo actualizar el cliente",
  FAILED_TO_DELETE_CLIENT: "No se pudo eliminar el cliente",

  // Payment
  PAYMENT_NOT_FOUND: "Pago no encontrado",
  FAILED_TO_CREATE_PAYMENT: "No se pudo registrar el pago",
  FAILED_TO_UPDATE_PAYMENT: "No se pudo actualizar el pago",
  FAILED_TO_DELETE_PAYMENT: "No se pudo eliminar el pago",

  // Session
  SESSION_NOT_FOUND: "Sesión no encontrada",
  MAX_SESSIONS_REACHED: "Se ha alcanzado el límite de sesiones para este paquete",
  FAILED_TO_CREATE_SESSION: "No se pudo registrar la sesión",
  FAILED_TO_UPDATE_SESSION: "No se pudo actualizar la sesión",
  FAILED_TO_DELETE_SESSION: "No se pudo eliminar la sesión",

} as const;

export type AppErrorCode = keyof typeof APP_ERRORS_ES;
