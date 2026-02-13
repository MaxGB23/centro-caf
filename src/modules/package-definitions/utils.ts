import type { PackageDefinition } from "@/core/db/generated/prisma/client";
import type { CreatePackageDefInput, UpdatePackageDefInput } from "./schemas";

export function getCreatePackageDefaults(): CreatePackageDefInput {
  return {
    id: "",
    name: "",
    sessions: 1,
    price: 0,
    description: "",
  };
}

export function getUpdatePackageDefDefaults(
  packageDef: PackageDefinition
): UpdatePackageDefInput {
  return {
    packageDefId: packageDef.id,
    name: packageDef.name,
    price: packageDef.price,
    status: packageDef.status as "Activo" | "Inactivo",
    description: packageDef.description ?? "",
  };
}
