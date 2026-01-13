export const AUTH_ERRORS_ES = {
  USER_NOT_FOUND: "Usuario no encontrado",
  USER_ALREADY_EXISTS: "El usuario ya existe",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Este usuario ya existe, utiliza otro correo",

  INVALID_EMAIL: "El correo no es válido",
  INVALID_PASSWORD: "La contraseña no es válida",
  INVALID_EMAIL_OR_PASSWORD: "Correo o contraseña incorrectos",

  EMAIL_NOT_VERIFIED: "El correo no ha sido verificado",
  SESSION_EXPIRED: "La sesión ha expirado",

  FAILED_TO_CREATE_USER: "No se pudo crear el usuario, intenta de nuevo",
  FAILED_TO_CREATE_SESSION: "No se pudo iniciar sesión, intenta de nuevo",
  FAILED_TO_GET_SESSION: "No se pudo obtener la sesión, intenta de nuevo",
  FAILED_TO_GET_USER_INFO: "No se pudo obtener la información del usuario, intenta de nuevo",
  FAILED_TO_UPDATE_USER: "No se pudo actualizar el usuario, intenta de nuevo",
  FAILED_TO_UPDATE_PASSWORD: "No se pudo actualizar la contraseña",

  ACCOUNT_NOT_FOUND: "Cuenta no encontrada",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "Cuenta no encontrada",
  FAILED_TO_UNLINK_LAST_ACCOUNT: "No puedes desvincular la última cuenta",

  INVALID_TOKEN: "Token inválido",
  ID_TOKEN_NOT_SUPPORTED: "El token de identificación no es compatible",
  PROVIDER_NOT_FOUND: "Proveedor no disponible",

  PASSWORD_TOO_SHORT: "La contraseña es demasiado corta",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga",
  USER_ALREADY_HAS_PASSWORD: "El usuario ya tiene una contraseña asignada",
  EMAIL_CAN_NOT_BE_UPDATED: "El correo no puede ser actualizado",

  // Package errors
  PACKAGE_CODE_ALREADY_EXISTS: "Este código de paquete ya existe",
  PACKAGE_NOT_FOUND: "Paquete no encontrado",
  FAILED_TO_CREATE_PACKAGE: "No se pudo crear el paquete, intenta de nuevo",
  FAILED_TO_UPDATE_PACKAGE: "No se pudo actualizar el paquete, intenta de nuevo",
  FAILED_TO_DELETE_PACKAGE: "No se pudo eliminar el paquete, intenta de nuevo",
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERRORS_ES;

const DEFAULT_AUTH_ERROR = "Por favor intenta de nuevo.";
const UNKNOWN_AUTH_ERROR = "Ha ocurrido un error inesperado";

export function mapAuthError(code?: string): string {
  if (!code) return UNKNOWN_AUTH_ERROR;

  return AUTH_ERRORS_ES[code as AuthErrorCode] ?? DEFAULT_AUTH_ERROR;
}
