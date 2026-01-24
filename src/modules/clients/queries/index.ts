// Client queries - atomized and focused

// Analytics Queries
export {
  getAnalyticsBaseStats,
  getGroupedAnalyticsData,
  getHistoricalAnalytics,
} from "./analytics/get-analytics-data";
export {
  getChartDataAction,
  getHistoricalAnalyticsAction,
  revalidateAnalyticsBaseStats,
  revalidateHistoricalAnalytics,
} from "./analytics/get-chart-data";
export { getDashboardClientsBase } from "./dashboard/get-dashboard-clients-base";
// Dashboard Queries
export {
  getDashboardClients,
  getDashboardStats,
} from "./dashboard/get-dashboard-data";
export { getClientDetail } from "./details/get-client-detail";
export { getClientInfoData } from "./details/get-client-info-data";
// Details Queries
export { getClientSummary } from "./details/get-client-summary";
export { getClientTotals } from "./details/get-client-totals";
export {
  getFullClientPaymentsAction,
  getFullClientSessionsAction,
} from "./details/get-full-history";
