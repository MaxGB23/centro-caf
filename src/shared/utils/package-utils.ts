/**
 * Package Business Logic Utilities
 * 
 * Centralized location for all package-related calculations and business rules.
 * This eliminates duplication across queries and ensures consistency.
 */


/**
 * Map of package types to their total session counts
 */
export const PACKAGE_SESSIONS_MAP: Record<string, number> = {
  "S1": 1,
  "S5": 5,
  "S10": 10,
  "S15": 15,
  "S20": 20,
} as const;

/**
 * Get the total number of sessions for a given package type
 */
export function getPackageSessionsTotal(packageType: string): number {
  return PACKAGE_SESSIONS_MAP[packageType] || 0;
}

/**
 * Calculate the debt for a package given its total price and payments
 */
export function calculatePackageDebt(
  totalPrice: number,
  payments: { amount: number }[]
): number {
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  return totalPrice - totalPaid;
}

/**
 * Calculate the total amount paid for a package
 */
export function calculateTotalPaid(payments: { amount: number }[]): number {
  return payments.reduce((sum, p) => sum + p.amount, 0);
}

/**
 * Count the number of completed sessions
 */
export function calculateSessionsCompleted(
  sessions: { status: string }[]
): number {
  return sessions.filter((s) => s.status === "Asistida").length;
}

/**
 * Select the active package from a list of packages.
 * Returns the package with status "Activo", or the most recent package if none are active.
 */
export function selectActivePackage<
  T extends { status: string; startDate: Date }
>(packages: T[]): T | null {
  if (packages.length === 0) return null;
  
  // First, try to find a package with status "Activo"
  const activePackage = packages.find((pkg) => pkg.status === "Activo");
  if (activePackage) return activePackage;
  
  // Otherwise, return the most recent package (packages should be sorted by startDate desc)
  return packages[0] ?? null;
}

/**
 * Calculate the UI status for a package based on business rules
 * 
 * Rules:
 * - "Terminado": Package status is "Terminado"
 * - "Pagado": Package is fully paid (debt = 0) but not terminated
 * - "Adeudo": Package has outstanding debt
 * - "Activo": Default for active packages
 */
export function calculatePackageStatus(
  pkg: {
    status: string;
    totalPrice: number;
  },
  payments: { amount: number }[]
): "Activo" | "Terminado" | "Adeudo" | "Pagado" {
  if (pkg.status === "Terminado") {
    return "Terminado";
  }
  
  const debt = calculatePackageDebt(pkg.totalPrice, payments);
  
  if (debt === 0) {
    return "Pagado";
  }
  
  if (debt > 0) {
    return "Adeudo";
  }
  
  return "Activo";
}

/**
 * Calculate sessions remaining for a package
 */
export function calculateSessionsRemaining(
  packageType: string,
  sessions: { status: string }[]
): number {
  const total = getPackageSessionsTotal(packageType);
  const completed = calculateSessionsCompleted(sessions);
  return Math.max(0, total - completed);
}

/**
 * Format sessions as a string "completed / total"
 */
export function formatSessionsString(
  packageType: string,
  sessions: { status: string }[]
): string {
  const total = getPackageSessionsTotal(packageType);
  const completed = calculateSessionsCompleted(sessions);
  return `${completed} / ${total}`;
}
