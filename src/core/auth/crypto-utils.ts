import { hashPassword as libHash } from "better-auth/crypto";

/**
 * Wrapper para el hashing de contraseñas.
 * Nos protege si Better Auth cambia su API de crypto o si decidimos cambiar de librería.
 */

export async function secureHash(password: string) {
  return libHash(password);
}
