
import { formatToUTCInputDate, getBrowserLocalInputValue } from "@/shared/utils/date-helpers";
import type { PackageDefinitionPrisma } from "@/modules/package-definitions/schemas";
import {
  type CreatePackageFormValues,
  type PackageStatus,
  type PackageType,
  type UpdatePackageFormValues,
} from "./schemas";

/**
 * Retorna los valores por defecto para el formulario de creación de paquete.
 * Si hay paquetes disponibles, usa el primero como default.
 * Si no, usa valores vacíos/mínimos.
 */
export function getCreatePackageDefaults(
  availablePackages?: PackageDefinitionPrisma[]
): CreatePackageFormValues {
  // Find first active package or use first available
  const defaultPackage = availablePackages?.find(p => p.status === "Activo") ?? availablePackages?.[0];

  return {
    packageType: defaultPackage?.id ?? "",
    totalPrice: defaultPackage?.price ?? 0,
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
    startDate: formatToUTCInputDate(pkg.startDate),
  };
}
