"use server";

import { revalidateTag } from "next/cache";
import { validateSession } from "@/core/auth/guards";
import {
  getCDMXDailyRange,
  getUTCEndOfDayFromLocalStart,
} from "@/shared/utils/date-helpers";
import {
  getGroupedAnalyticsData,
  getHistoricalAnalytics,
} from "./get-analytics-data";

export async function getChartDataAction(days: number) {
  await validateSession();
  // Use CDMX "end of today" to ensure we include all sessions from today,
  // especially if server time (UTC) is behind local "end of day".
  const { start: todayStart, end: todayEnd } = getCDMXDailyRange();
  // console.log("HoyInicio", todayStart, "HoyFin", todayEnd);

  const endDate = todayEnd;
  const startDate = new Date(todayStart);
  startDate.setDate(startDate.getDate() - days);

  let grouping: "week" | "fortnight" | "month" = "week";

  if (days <= 30) {
    grouping = "week";
  } else if (days <= 90) {
    grouping = "fortnight";
  } else {
    grouping = "month";
  }

  // Create a specific end date for payments to avoid "tomorrow's" data in UTC
  // Since payments are stored in UTC dates, we want to stop at the end of the current UTC day
  // (23:59:59.999) rather than the end of the local day (which spills into next UTC day).
  const paymentEndDate = getUTCEndOfDayFromLocalStart(todayStart);

  // console.log("PaymentEndDate (Calculated)", paymentEndDate.toISOString())

  return await getGroupedAnalyticsData(
    startDate,
    endDate,
    grouping,
    paymentEndDate,
  );
}

export async function getHistoricalAnalyticsAction() {
  return await getHistoricalAnalytics();
}

export async function revalidateAnalyticsBaseStats() {
  revalidateTag("analytics-base-stats", { expire: 0 });
  revalidateTag("analytics-grouped-data", { expire: 0 });
}

export async function revalidateHistoricalAnalytics() {
  revalidateTag("analytics-historical", { expire: 0 });
}
