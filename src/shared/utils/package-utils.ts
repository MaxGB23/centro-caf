/**
 * Package Business Logic Utilities
 *
 * Centralized location for all package-related calculations and business rules.
 * This eliminates duplication across queries and ensures consistency.
 */

import { packageSessionLimits } from "../constants/packages";

/**
 * Get the total number of sessions for a given package type
 */
export function getPackageSessionsTotal(packageType: string): number {
  return packageSessionLimits[packageType] || 0;
}

/**
 * Calculate the debt for a package given its total price and payments
 */
export function calculatePackageDebt(
  totalPrice: number,
  payments: { amount: number }[],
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
 * Calculate the total debt for a client across ALL packages
 * 
 * This sums the debt (totalPrice - totalPaid) for each package.
 * Positive values = client owes money
 * Negative values = client has overpaid (saldo a favor)
 * 
 * @param packages - Array of packages with totalPrice and payments
 * @returns Total debt across all packages (can be negative if overpaid)
 */
export function calculateClientTotalDebt(
  packages: Array<{
    totalPrice: number;
    payments: { amount: number }[];
  }>,
): number {
  return packages.reduce((totalDebt, pkg) => {
    const debt = calculatePackageDebt(pkg.totalPrice, pkg.payments);
    return totalDebt + debt;
  }, 0);
}


/**
 * Count the number of completed sessions (Status: "Asistida")
 * Used for frontend progress display (e.g. "3/10 Completed")
 */
export function calculateSessionsCompleted(
  sessions: { status: string }[],
): number {
  return sessions.filter((s) => s.status === "Asistida").length;
}

/**
 * Count the number of slots used (Asistida + Pendiente)
 * Used for backend validation (Quota)
 */
export function calculateUsedSlots(
  sessions: { status: string }[],
): number {
  return sessions.filter((s) => s.status === "Asistida" || s.status === "Pendiente").length;
}

/**
 * Calculate available slots for new sessions
 * Formula: Total - (Asistida + Pendiente)
 * Cancelled sessions do NOT consume slots.
 */
export function calculateAvailableSlots(
  packageType: string,
  sessions: { status: string }[],
): number {
  const total = getPackageSessionsTotal(packageType);
  const used = calculateUsedSlots(sessions);
  return Math.max(0, total - used);
}

/**
 * Get full session counts for a package
 * Useful for detailed summary and analytics
 */
export function getPackageSessionCounts(
  packageType: string,
  sessions: { status: string }[],
) {
  const total = getPackageSessionsTotal(packageType);
  const completed = sessions.filter((s) => s.status === "Asistida").length;
  const pending = sessions.filter((s) => s.status === "Pendiente").length;
  const cancelled = sessions.filter((s) => s.status === "Cancelada").length;

  const used = completed + pending;
  const available = Math.max(0, total - used);

  return {
    total,
    completed, // Asistida
    pending,   // Pendiente
    cancelled, // Cancelada
    used,      // Asistida + Pendiente
    available, // Total - Used
  };
}

/**
 * Select the active package from a list of packages.
 * Prioritizes packages with status "Activo", "Adeudo", or "Pagado" (anything not "Terminado").
 * Assumes the list is already sorted by startDate desc.
 */
export function selectActivePackage<
  T extends { status: string; startDate: Date },
>(packages: T[]): T | null {
  if (packages.length === 0) return null;

  // Try to find the most recent non-terminated package
  const currentlyActive = packages.find((pkg) => pkg.status !== "Terminado");
  if (currentlyActive) return currentlyActive;

  // If all are terminated, we don't return an "active" package
  // This ensures the UI can show "No hay paquete activo" correctly.
  return null;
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
  payments: { amount: number }[],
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
  sessions: { status: string }[],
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
  sessions: { status: string }[],
): string {
  const total = getPackageSessionsTotal(packageType);
  const completed = calculateSessionsCompleted(sessions);
  return `${completed} / ${total}`;
}

/**
 * Get the next pending session for a package
 * Returns the earliest scheduled session with status "Pendiente"
 */
export function getNextPendingSession<T extends { status: string; sessionDate: Date | null }>(
  sessions: T[]
): T | undefined {
  if (!sessions || sessions.length === 0) return undefined;

  return sessions
    .filter((s) => s.status === "Pendiente" && s.sessionDate)
    .sort((a, b) => {
      const dateA = new Date(a.sessionDate!).getTime();
      const dateB = new Date(b.sessionDate!).getTime();
      return dateA - dateB;
    })[0];
}
