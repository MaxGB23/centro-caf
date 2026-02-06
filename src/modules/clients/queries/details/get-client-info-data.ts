/**
 * Fetch client data with active package summary for the "info" tab.
 * This query respects fetching boundaries by only bringing data visible in the info tab.
 *
 * Fetches:
 * - Client base data (name, age, email, phone, pathology, notes, status)
 * - Active package with sessions and payments (for summary card)
 * - Total debt across all packages (for header badge)
 *
 * Does NOT fetch:
 * - Historical packages (only active)
 * - Complete sessions list (only what's needed for active package summary)
 * - Complete payments list (only what's needed for debt calculation)
 */
import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import {
  calculatePackageDebt,
  calculateSessionsCompleted,
  calculateTotalPaid,
  getPackageSessionsTotal,
  selectActivePackage,
} from "@/shared/utils/package-utils";

/**
 * Fetch client data with active package summary for the "info" tab.
 * This query respects fetching boundaries by only bringing data visible in the info tab.
 *
 * Fetches:
 * - Client base data (name, age, email, phone, pathology, notes, status)
 * - Active package with sessions and payments (for summary card)
 * - Total debt across all packages (for header badge)
 *
 * Does NOT fetch:
 * - Historical packages (only active)
 * - Complete sessions list (only what's needed for active package summary)
 * - Complete payments list (only what's needed for debt calculation)
 */
export const getClientInfoData = async (clientId: string) => {
  await validateSession();

  const [client, debtAggregates] = await Promise.all([
    // Query 1: Client data + Active/Most Recent Package
    // We only fetch the most recent package to show in the summary.
    // We do NOT fetch all historical packages/sessions here.
    prisma.client.findUnique({
      where: { id: clientId },
      include: {
        packages: {
          include: {
            sessions: {
              select: {
                id: true,
                status: true,
                sessionDate: true,
              },
            },
            payments: {
              select: {
                amount: true,
              },
            },
          },
          orderBy: {
            startDate: "desc",
          },
        },
      },
    }),

    // Query 2 & 3: Consolidated Debt Aggregates
    // We need the total debt across ALL packages, but we don't need the package objects.
    // We fetch global matching sums.
    Promise.all([
      prisma.clientPackage.aggregate({
        where: { clientId },
        _sum: { totalPrice: true },
      }),
      prisma.payment.aggregate({
        where: { clientPackage: { clientId } },
        _sum: { amount: true },
      }),
    ]),
  ]);

  if (!client) return null;

  const [totalPriceAgg, totalPaidAgg] = debtAggregates;
  const totalGlobalPrice = totalPriceAgg._sum.totalPrice ?? 0;
  const totalGlobalPaid = totalPaidAgg._sum.amount ?? 0;
  const totalDebt = totalGlobalPrice - totalGlobalPaid;

  // The "active" package is determined by business logic:
  // prioritized "Activo" status, otherwise most recent.
  const activePackage = selectActivePackage(client.packages);

  const totalSessions = activePackage
    ? getPackageSessionsTotal(activePackage.packageType)
    : 0;

  const completedSessions = activePackage
    ? calculateSessionsCompleted(activePackage.sessions)
    : 0;

  // Next session: earliest pending session (matches DataTable logic)
  // We don't filter by date here - the UI will show if it's overdue
  const nextSession = activePackage
    ? activePackage.sessions
      .filter((s) => s.status === "Pendiente" && s.sessionDate)
      .sort(
        (a, b) =>
          (a.sessionDate?.getTime() ?? 0) - (b.sessionDate?.getTime() ?? 0),
      )[0]
    : null;

  // Debt for active/current package
  const activePackageDebt = activePackage
    ? calculatePackageDebt(activePackage.totalPrice, activePackage.payments)
    : 0;

  return {
    id: client.id,
    name: client.name,
    age: client.age,
    email: client.email,
    phone: client.phone,
    pathology: client.pathology,
    notes: client.notes,
    status: client.status,

    totalDebt: totalDebt,

    activePackage: activePackage
      ? {
        id: activePackage.id,
        type: activePackage.packageType,
        sessionsRemaining: totalSessions - completedSessions,
        sessionsTotal: totalSessions,
        currentDebt: activePackageDebt,
        nextSessionDate: nextSession?.sessionDate || null,
        nextSessionId: nextSession?.id || null,
      }
      : null,
  };
};
