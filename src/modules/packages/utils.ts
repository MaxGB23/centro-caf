
import { formatToLocalInputDate, getBrowserLocalInputValue } from "@/shared/utils/date-helpers";
import {
  type CreatePackageFormValues,
  type PackageStatus,
  type PackageType,
  type UpdatePackageFormValues,
} from "./schemas";

/**
 * Retorna los valores por defecto para el formulario de creación de paquete.
 * Inicializa con el paquete más pequeño (S1) y la fecha actual.
 */
export function getCreatePackageDefaults(): CreatePackageFormValues {
  return {
    packageType: "S1",
    totalPrice: 350, // Default to S1 price
    startDate: getBrowserLocalInputValue(),
  };
}

/**
 * Retorna los valores por defecto para el formulario de edición de paquete.
 * Transforma los datos del paquete existente en valores seguros para el formulario.
 */
export function getUpdatePackageDefaults(pkg: {
  type: PackageType;
  cost: number;
  status: PackageStatus;
  startDate: Date;
}): UpdatePackageFormValues {
  return {
    packageType: pkg.type,
    totalPrice: pkg.cost,
    status: pkg.status,
    startDate: formatToLocalInputDate(pkg.startDate),
  };
}
