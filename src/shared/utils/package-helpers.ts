/**
 * Package Display Utilities
 * 
 * Helpers para mostrar nombres de paquetes de manera consistente,
 * soportando tanto paquetes legacy como dinámicos.
 */

import { packageNames } from "@/shared/constants/packages";

/**
 * Obtiene el nombre de display para un paquete.
 * 
 * Lógica:
 * 1. Si es un paquete legacy (S1, S5, etc.), usa packageNames
 * 2. Si no, retorna el ID tal cual (asumiendo que es el nombre del paquete dinámico)
 * 
 * @param packageType - ID del paquete (puede ser legacy como "S1" o dinámico como "paq_123")
 * @returns Nombre de display del paquete
 * 
 * @example
 * getPackageDisplayName("S1") // "1 sesión"
 * getPackageDisplayName("paq_abc123") // "paq_abc123" (o el nombre si se pasa packageDefinition)
 */
export function getPackageDisplayName(packageType: string): string {
  return packageNames[packageType] || packageType;
}

/**
 * Obtiene el nombre de display para un paquete con información completa.
 * Útil cuando tienes acceso a la definición del paquete.
 * 
 * @param packageType - ID del paquete
 * @param packageDefinition - Opcional: objeto con información del paquete { name: string }
 * @returns Nombre de display del paquete
 * 
 * @example
 * getPackageDisplayNameWithDef("S1") // "1 sesión"
 * getPackageDisplayNameWithDef("paq_123", { name: "Paquete Premium" }) // "Paquete Premium"
 */
export function getPackageDisplayNameWithDef(
  packageType: string,
  packageDefinition?: { name: string } | null
): string {
  // Si tenemos la definición, usarla
  if (packageDefinition?.name) {
    return packageDefinition.name;
  }
  
  // Fallback a legacy o ID
  return getPackageDisplayName(packageType);
}

/**
 * Verifica si un packageType es legacy.
 * 
 * @param packageType - ID del paquete
 * @returns true si es un paquete legacy (S1, S5, S10, S20)
 */
export function isLegacyPackage(packageType: string): boolean {
  const legacyPackages = ["S1", "S5", "S10", "S15", "S20"];
  return legacyPackages.includes(packageType);
}
