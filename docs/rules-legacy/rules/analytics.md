---
trigger: model_decision
description: Apply for analytics, metrics, charts, date ranges, historical data, SQL aggregations, timezones, or performance.
---

# 📊 Analytics Rules

## 📍 Context & Key Files
- **Queries**: `src/modules/[module]/queries/`
- **Timezone Helpers**: `src/shared/utils/date-helpers.ts`
- **Charts Components**: `src/modules/[module]/components/` or `src/app/(dashboard)/analiticas/`

## 1. Source of Truth
- **Active Clients**: `SessionRecord.sessionDate`. Count `DISTINCT clientId` per period.
  - 🚫 NEVER use `startDate` of packages or `createdAt`.
- **Earnings**: `Payment.paymentDate` (logical day). Aggregated by day/week/month.

## 2. Timezone Handling (CDMX)
- **General**: All calculations in `America/Mexico_City`.
- **Sessions (DateTime)**: `sessionDate` has time. **MUST** adjust timezone in SQL before grouping (`AT TIME ZONE`).
- **Payments/Packages (Date-only)**: Treat as absolute days (`00:00:00`). No TZ conversion needed.

## 3. Analysis Ranges
- **30 days**: Group by Week (ISO/Natural).
- **90 days**: Group by Fortnight (1–15, 16–end).
- **365 days**: Group by Month.
- *Ranges are inclusive. Always include Day 1 of the month.*

## 4. Performance & Free Tier
- **Expensive Calculations** (Lifetime earnings, >90 days):
  - 🚫 NO auto-run on dashboard load.
  - ✅ execution in **Server Actions** on-demand (button click) or manual refresh.
- **Caching**:
  - ✅ Request/navigation cache allowed.
  - 🚫 NO global auto-cache for complex analytics.
  - Priority: 1. Min Invocations, 2. Min CPU time.

## 5. Implementation
- **Validation**: Verify Source of Truth, Timezone, and `DISTINCT` before coding.
- **Output Contract**:
  ```ts
  { date: string /* YYYY-MM-DD */, pacientes?: number, ganancias?: number }[]
  ```
  - *No heavy business logic in frontend.*