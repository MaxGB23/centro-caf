import type {
  CreatePackageDefFormValues,
  UpdatePackageDefFormValues,
  PackageDefinitionPrisma
} from "./schemas";

export function getCreatePackageDefaults(): CreatePackageDefFormValues {
  return {
    packageDefId: "",
    name: "",
    sessions: "",
    price: "",
    description: "",
  };
}

export function getUpdatePackageDefDefaults(
  packageDef: PackageDefinitionPrisma
): UpdatePackageDefFormValues {
  return {
    name: packageDef.name,
    price: packageDef.price,
    status: packageDef.status as "Activo" | "Inactivo",
    description: packageDef.description ?? "",
  };
}
