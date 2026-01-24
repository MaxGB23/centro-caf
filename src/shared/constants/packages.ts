/**
 * Definición maestra de los paquetes del sistema.
 * Esta es la ÚNICA fuente de verdad para nombres, costos y límites de sesiones.
 */

export const PACKAGE_CONFIG = {
  S1: { label: "1 sesión", sessions: 1, cost: 350 },
  S5: { label: "5 sesiones", sessions: 5, cost: 1400 },
  S10: { label: "10 sesiones", sessions: 10, cost: 2800 },
  S15: { label: "15 sesiones", sessions: 15, cost: 4200 },
  S20: { label: "20 sesiones", sessions: 20, cost: 5600 },
} as const;

export type PackageKey = keyof typeof PACKAGE_CONFIG;

// --- Helpers derivados para facilidad de uso ---

/** Mapa de Clave -> Nombre visible (ej: "S5" -> "5 sesiones") */
export const packageNames: Record<string, string> = Object.fromEntries(
  Object.entries(PACKAGE_CONFIG).map(([key, val]) => [key, val.label]),
);

/** Mapa de Clave -> Costo (ej: "S5" -> 1400) */
export const packageCosts: Record<string, number> = Object.fromEntries(
  Object.entries(PACKAGE_CONFIG).map(([key, val]) => [key, val.cost]),
);

/** Mapa de Clave -> Total de Sesiones (ej: "S5" -> 5) */
export const packageSessionLimits: Record<string, number> = Object.fromEntries(
  Object.entries(PACKAGE_CONFIG).map(([key, val]) => [key, val.sessions]),
);
