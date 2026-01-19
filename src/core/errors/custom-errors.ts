
export class UnauthorizedError extends Error {
  constructor(message = "Debes iniciar sesión para realizar esta acción") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "No tienes permisos para realizar esta acción") {
    super(message);
    this.name = "ForbiddenError";
  }
}
