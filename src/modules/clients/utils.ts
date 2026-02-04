import { type CreateClientFormValues, type UpdateClientFormValues } from "./schemas";

/**
 * Retorna los valores por defecto para el formulario de creación de cliente.
 * Centraliza la inicialización para evitar lógica inline y "magic castings" en componentes.
 */
export function getCreateClientDefaults(): CreateClientFormValues {
  return {
    name: "",
    age: "",
    phone: "",
    email: "",
    pathology: "",
    notes: "",
  };
}

/**
 * Retorna los valores por defecto para el formulario de edición de cliente.
 * Transforma los datos del cliente (con nulls) en valores seguros para el formulario.
 */
export function getUpdateClientDefaults(client: {
  name: string;
  age: number;
  pathology: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  status: "Activo" | "Inactivo";
}): UpdateClientFormValues {
  return {
    name: client.name,
    age: client.age,
    pathology: client.pathology,
    email: client.email ?? "",
    phone: client.phone ?? "",
    notes: client.notes ?? "",
    status: client.status,
  };
}
