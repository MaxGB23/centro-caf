---
trigger: always_on
---

# 📚 Project Rules Index

This project uses a modular documentation system to reduce token consumption.
**Do not read all files.** Only read the rule file relevant to your current task.

| Rule File | Context / Keywords | Description |
| :--- | :--- | :--- |
| **`rules/analytics.md`** | `analytics` `metrics` `charts` `dates` `history` | Rules for aggregating data, handling timezones in SQL, and performance for dashboards. |
| **`rules/architecture.md`** | `refactor` `structure` `fetching` `server-components` | Core architectural decisions, server/client boundaries, atomization, and layer rules. |
| **`rules/dates.md`** | `Date` `DateTime` `timezone` `inputs` | Strict rules for handling dates (UTC vs Local) and inputs. |
| **`rules/error-handling.md`** | `error` `try/catch` `toast` `auth-error` | How to handle errors in Server Actions, UI, and Authentication. |
| **`rules/schemas.md`** | `zod` `schema` `validation` | Where to place Zod schemas (Domain vs Action). |
| **`rules/security.md`** | `auth` `rbac` `session` `protection` | Authentication boundaries, role checks, and secure Server Actions. |
| **`rules/stack.md`** | `versions` `libraries` `nextjs` `react` | Source of truth for library versions and stack decisions. |
| **`rules/styling.md`** | `tailwind` `css` `ui` | Formatting and styling guidelines using Tailwind CSS. |

## 📉 Optimization Summary
- **Refactored**: `REFACTOR_RULES.md` split into specialized atomic files.
- **Removed**: Redundant prose, excessive examples, and generic "how-to" text.
- **Merged**:
  - `Server-Only Boundaries` $\rightarrow$ `architecture.md`
  - `Server Actions Security` $\rightarrow$ `security.md` & `error-handling.md`

