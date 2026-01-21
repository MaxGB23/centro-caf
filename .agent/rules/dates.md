---
trigger: model_decision
description: Apply for dates, times, calendars, payments, packages, sessions, analytics, inputs, or timezone handling (UTC vs CDMX).
---

# 📅 Date & Time Rules

## 📍 Context & Key Files
- **Mandatory Helpers**: `src/shared/utils/date-helpers.ts`
- **DB Schema**: `prisma/schema.prisma`

## 1. Classification (Mandatory)
- **Date-only** (Calendar): Represents a day (Payments, Packages, Deadlines).
  - ❌ No time, No TZ dependence.
  - ✅ Treat as `YYYY-MM-DD`. Store as UTC `00:00:00`.
  - Display with `timeZone: 'UTC'`.
- **DateTime** (Events): Represents an instant (Sessions, Appointments).
  - ✅ Has time, Depends on User TZ (CDMX).
  - Store in UTC. Display in Local TZ (CDMX).

## 2. Official Timezone Convention
- **Local / Browser**: The user's browser context (Nav). Use only for `<input>` defaults or client-only logic.
- **CDMX**: The source of truth for Business Logic (Acámbaro). All schedules, ranges, and reports align to this.
- **UTC**: The storage format (Database). All persistence happens here.

## 3. Naming Convention
All helpers **MUST** indicate input and output timezone in their name:
- `parse[InputZone]To[OutputZone]`
- Examples:
  - `parseBrowserLocalToUTC` (Client -> Server)
  - `parseCDMXToUTC` (Business Logic -> Server)
  - `getBrowserLocalInputValue` (Browser -> UI)

## 4. Database Persistence
- **Date-only**: Store as `Date` (UTC 00:00).
- **DateTime**: Store always in UTC.

## 5. Shared Helpers
- **Mandatory**: All conversions must use centralized helpers.
- ❌ **Prohibited**: Direct manipulation in components, `new Date(string)` without TZ control, `toISOString` for inputs.

## 6. Logic vs Presentation Segregation
- **Helpers (`date-helpers.ts`)**: TECHNICAL TRUTH.
  - Calculations (`addDays`), ranges, `<input>` formatting.
  - Returns: `Date` or tech strings (`YYYY-MM-DD`, `HH:mm`).
  - **Rule**: All calculations/logic live here.
- **Format (`format.ts`)**: AESTHETIC UI.
  - Internationalization (`es-MX`), currency, labels.
  - Returns: Human-readable strings.
  - **Forbidden**: `new Date()` or arithmetic inside formatting.
- **Naming**:
  - `formatTo...Input...` $\rightarrow$ **Helper** (Machine).
  - `format...` $\rightarrow$ **Format** (Human).