import { unstable_cache } from "next/cache";
import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

import {
  getCDMXLast3MonthsRange,
  getCDMXMonthRange,
} from "@/shared/utils/date-helpers";

// Basic stats for quick dashboard/analytics overview
// Cached in Data Cache for 16 hours to reduce load
// INTERNAL CACHED FUNCTION
const _getAnalyticsBaseStats = unstable_cache(
  async () => {
    const { start: startOfMonth, end: endOfMonth } = getCDMXMonthRange();
    const { start: startOfThreeMonthsAgo, end: endOfThreeMonthsAgo } =
      getCDMXLast3MonthsRange();

    const [monthlyEarnings, threeMonthsEarnings] = await Promise.all([
      // Monthly Earnings
      prisma.payment.aggregate({
        where: {
          paymentDate: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
        _sum: {
          amount: true,
        },
      }),

      // Last 3 Months Earnings
      prisma.payment.aggregate({
        where: {
          paymentDate: {
            gte: startOfThreeMonthsAgo,
            lte: endOfThreeMonthsAgo,
          },
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    return {
      monthlyEarnings: monthlyEarnings._sum.amount ?? 0,
      threeMonthsEarnings: threeMonthsEarnings._sum.amount ?? 0,
    };
  },
  ["analytics-base-stats"],
  { revalidate: 57600, tags: ["analytics-base-stats"] }, // 16 hours
);

export const getAnalyticsBaseStats = async () => {
  await validateSession();
  return _getAnalyticsBaseStats();
};

// Costly query: Run only on demand
// Cached in Data Cache for 1 week to reduce expensive aggregations
// INTERNAL CACHED FUNCTION
const _getHistoricalAnalytics = unstable_cache(
  async () => {
    const historicalEarnings = await prisma.payment.aggregate({
      _sum: {
        amount: true,
      },
    });

    return {
      historicalEarnings: historicalEarnings._sum.amount ?? 0,
    };
  },
  ["analytics-historical"],
  { revalidate: 604800, tags: ["analytics-historical"] }, // 1 week
);

export const getHistoricalAnalytics = async () => {
  await validateSession();
  return _getHistoricalAnalytics();
};

// Helper to get SQL grouping logic
// RangeType: 'week' | 'fortnight' | 'month' (day is implicit fallback if needed, but not requested for main logic)
// Cached in Data Cache for 16 hours
// INTERNAL CACHED FUNCTION
const _getGroupedAnalyticsData = unstable_cache(
  async (
    startDate: Date,
    endDate: Date,
    grouping: "week" | "fortnight" | "month",
    paymentEndDate?: Date, // Optional specific end date for payments
  ) => {
    // console.log("startDate", startDate, "endDate", endDate, "grouping", grouping, "paymentEndDate", paymentEndDate);
    // 1. Define Date Projection for Sessions (CDMX)
    // We use a CTE or direct replacement.
    // CDMX Timestamp: "sessionDate" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Mexico_City'

    let dateProjectionSession = "";
    let dateProjectionPayment = "";

    if (grouping === "week") {
      // Mondays as start of week
      dateProjectionSession = `TO_CHAR(DATE_TRUNC('week', "sessionDate" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Mexico_City'), 'YYYY-MM-DD')`;
      dateProjectionPayment = `TO_CHAR(DATE_TRUNC('week', "paymentDate"), 'YYYY-MM-DD')`;
    } else if (grouping === "month") {
      dateProjectionSession = `TO_CHAR(DATE_TRUNC('month', "sessionDate" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Mexico_City'), 'YYYY-MM-DD')`;
      dateProjectionPayment = `TO_CHAR(DATE_TRUNC('month', "paymentDate"), 'YYYY-MM-DD')`;
    } else if (grouping === "fortnight") {
      // 1-15 -> 01, 16-end -> 16
      dateProjectionSession = `
      CASE 
        WHEN EXTRACT(DAY FROM ("sessionDate" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Mexico_City')) <= 15 
        THEN TO_CHAR("sessionDate" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-01')
        ELSE TO_CHAR("sessionDate" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-16')
        END
    `;
      // Payments are pure dates
      dateProjectionPayment = `
      CASE 
        WHEN EXTRACT(DAY FROM "paymentDate") <= 15 
        THEN TO_CHAR("paymentDate", 'YYYY-MM-01')
        ELSE TO_CHAR("paymentDate", 'YYYY-MM-16')
        END
    `;
    }

    // 1. Get raw data for Active Clients
    // Rule: COUNT(DISTINCT c."clientId")
    // Rule: sessionDate IS NOT NULL
    // Rule: Only count "Asistida" sessions (actual attendance)
    const clientsQuery = `
    SELECT
      ${dateProjectionSession} as date,
      COUNT(DISTINCT c."clientId") as count
    FROM "session_records" s
    JOIN "client_packages" c ON s."clientPackageId" = c.id
    WHERE s."sessionDate" >= $1
      AND s."sessionDate" <= $2
      AND s."sessionDate" IS NOT NULL
      AND s."status" = 'Asistida'
    GROUP BY 1
    ORDER BY 1 ASC
  `;

    // 2. Get raw data for Earnings
    // Rule: SUM("amount")
    // Note: Payments use their own end date if provided, strictly handling UTC boundaries
    const earningsQuery = `
    SELECT
      ${dateProjectionPayment} as date,
      SUM("amount") as amount
    FROM "payments"
    WHERE "paymentDate" >= $1
      AND "paymentDate" <= $2
    GROUP BY 1
    ORDER BY 1 ASC
  `;

    // Execute in parallel
    // Pass paymentEndDate ?? endDate for the earnings query
    const [clientsData, earningsData] = await Promise.all([
      prisma.$queryRawUnsafe<{ date: string; count: bigint }[]>(
        clientsQuery,
        startDate,
        endDate,
      ),
      prisma.$queryRawUnsafe<{ date: string; amount: bigint }[]>(
        earningsQuery,
        startDate,
        paymentEndDate ?? endDate,
      ),
    ]);

    // 3. Merge
    const combinedData = new Map<
      string,
      { date: string; ganancias: number; pacientes: number }
    >();

    // Initialize with all dates found in either set to ensure continuity if data exists
    const allDates = new Set([
      ...clientsData.map((d) => d.date),
      ...earningsData.map((d) => d.date),
    ]);

    allDates.forEach((date) => {
      combinedData.set(date, { date, ganancias: 0, pacientes: 0 });
    });

    clientsData.forEach((item) => {
      if (combinedData.has(item.date)) {
        combinedData.get(item.date)!.pacientes = Number(item.count);
      }
    });

    earningsData.forEach((item) => {
      if (combinedData.has(item.date)) {
        combinedData.get(item.date)!.ganancias = Number(item.amount); // Convert BigInt
      }
    });

    return Array.from(combinedData.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );
  },
  ["analytics-grouped-data"],
  { revalidate: 57600, tags: ["analytics-grouped-data"] }, // 16 hours
);

export const getGroupedAnalyticsData = async (
  startDate: Date,
  endDate: Date,
  grouping: "week" | "fortnight" | "month",
  paymentEndDate?: Date,
) => {
  await validateSession();
  return _getGroupedAnalyticsData(startDate, endDate, grouping, paymentEndDate);
};
