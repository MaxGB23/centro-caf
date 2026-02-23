export const APP_ERRORS_ES = {
  // Generic
  UNKNOWN_ERROR: "Ha ocurrido un error inesperado",

  // Database Generic
  UNIQUE_CONSTRAINT: "Ya existe un registro con estos datos.",
  RECORD_NOT_FOUND: "El registro solicitado no existe.",
  FOREIGN_KEY_CONSTRAINT: "El registro no puede ser eliminado porque tiene datos relacionados.",

  VALIDATION_ERROR:
    "Un campo contiene información no permitida, por favor revisa con cuidado",

  // User
  USER_ALREADY_EXISTS: "El usuario ya existe",
  USER_NOT_FOUND: "Usuario no encontrado",
  CANNOT_DELETE_SELF: "No puedes eliminar tu propia cuenta",
  USER_UPDATE_WARNING: "Hubo un problema al actualizar algunos datos",

  // Package
  PACKAGE_CODE_ALREADY_EXISTS: "Este código de paquete ya existe",
  PACKAGE_NOT_FOUND: "Paquete no encontrado",
  PACKAGE_DEF_IN_USE: "No se puede eliminar este paquete, tiene clientes activos",

  // Client
  CLIENT_NOT_FOUND: "Cliente no encontrado",

  // Payment
  PAYMENT_NOT_FOUND: "Pago no encontrado",

  // Session
  SESSION_NOT_FOUND: "Sesión no encontrada",
  MAX_SESSIONS_REACHED:
    "Se ha alcanzado el límite de sesiones para este paquete",
  NO_MORE_SESSIONS_AVAILABLE:
    "No quedan cupos libres en este paquete",
  SESSION_DATE_REQUIRED:
    "La sesión no tiene fecha agendada. Edita la sesión para asignar una fecha antes de marcar asistencia",
  PENDING_SESSION_EXISTS:
    "Ya tienes una cita pendiente",
  SCHEDULE_CONFLICT:
    "Este horario ya está ocupado por otro paciente",

  // Auth
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "Este usuario ya existe, utiliza otro correo",
  INVALID_EMAIL: "El correo no es válido",
  INVALID_PASSWORD: "La contraseña no es válida",
  INVALID_EMAIL_OR_PASSWORD: "Correo o contraseña incorrectos",
  EMAIL_NOT_VERIFIED: "El correo no ha sido verificado",
  SESSION_EXPIRED: "La sesión ha expirado",
  AUTH_FAILED_TO_CREATE_SESSION: "No se pudo iniciar sesión, intenta de nuevo",
  FAILED_TO_GET_SESSION: "No se pudo obtener la sesión, intenta de nuevo",
  FAILED_TO_GET_USER_INFO:
    "No se pudo obtener la información del usuario, intenta de nuevo",
  AUTH_FAILED_TO_UPDATE_PASSWORD: "No se pudo actualizar la contraseña",
  FAILED_TO_UPDATE_PASSWORD: "No se pudo actualizar la contraseña",
  // Exito parcial 
  FAILED_TO_UPDATE_PASSWORD_PARTIAL: "Datos actualizados, pero no se pudo actualizar la contraseña",
  ACCOUNT_NOT_FOUND: "Cuenta no encontrada",
  INVALID_TOKEN: "Token inválido",
  PASSWORD_TOO_SHORT: "La contraseña es demasiado corta",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga",
  USER_ALREADY_HAS_PASSWORD: "El usuario ya tiene una contraseña asignada",

  // Authorization (New)
  UNAUTHORIZED: "Debes iniciar sesión para realizar esta acción",
  FORBIDDEN: "No tienes permisos para realizar esta acción",
} as const;

export type AppErrorCode = keyof typeof APP_ERRORS_ES;
