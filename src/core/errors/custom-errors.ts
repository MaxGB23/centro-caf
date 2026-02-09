export class UnauthorizedError extends Error {
  digest: string;
  constructor(message = "Debes iniciar sesión para realizar esta acción") {
    super(message);
    this.name = "UnauthorizedError";
    this.digest = "AUTH_ERROR";
  }
}

export class ForbiddenError extends Error {
  digest: string;
  constructor(message = "No tienes permisos para realizar esta acción") {
    super(message);
    this.name = "ForbiddenError";
    this.digest = "FORBIDDEN_ERROR";
  }
}
