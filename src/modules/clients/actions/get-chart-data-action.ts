'use server'

import { revalidateTag } from "next/cache";

import { getGroupedAnalyticsData, getHistoricalAnalytics } from "@/modules/clients/queries/get-analytics-data"
import { getCDMXDailyRange } from "@/shared/utils/date-helpers"

export async function getChartDataAction(days: number) {
  // Use CDMX "end of today" to ensure we include all sessions from today,
  // especially if server time (UTC) is behind local "end of day".
  const { start: todayStart, end: todayEnd } = getCDMXDailyRange()
  
  const endDate = todayEnd
  const startDate = new Date(todayStart)
  startDate.setDate(startDate.getDate() - days)
  
  let grouping: 'week' | 'fortnight' | 'month' = 'week'
  
  if (days <= 30) {
    grouping = 'week'
  } else if (days <= 90) {
    grouping = 'fortnight'
  } else {
    grouping = 'month'
  }
  
  return await getGroupedAnalyticsData(startDate, endDate, grouping)
}

export async function getHistoricalAnalyticsAction() {
  return await getHistoricalAnalytics()
}

export async function revalidateAnalyticsBaseStats() {
  revalidateTag('analytics-base-stats', { expire: 0 })
  revalidateTag('analytics-grouped-data', { expire: 0 })
}

export async function revalidateHistoricalAnalytics() {
  revalidateTag('analytics-historical', { expire: 0 })
}
