---
trigger: model_decision
description: Apply for architecture, refactors, data fetching, server components, queries, performance, DB usage, or scalability.
---

# 🏗️ Architecture & Refactor Rules

## 📍 Context & Key Files
- **Modules**: `src/modules/` (Domain Logic)
- **Shared**: `src/shared/` (Utilities, constants)
- **Core**: `src/core/` (Providers, DB, UI Base)
- **Routes**: `src/app/`

## 1. Core Principles
- **Server-First**: Fetching and validation in Server Components/Actions.
- **Minimization**: Minimize DB/PaaS requests. Optimize for Free Tier.
- **Pnpm**: Always use `pnpm`.

## 2. Layer Dependencies
- Direction: **Outside → Inside**.
- `modules` cannot import other `modules`.
- `shared/core` cannot import `modules`.
- Fix: Extract to `shared`, `core`, or invert dependency.

## 3. Atomization & Refactoring
- **One File = One Question** (UI, Data, or Logic?).
- **Refactor Trigger**: >150 lines, mixed responsibilities, or unclear intent.
- **NOT Atomization**: Splitting just to split (fragmentation).
- **DO NOT** atomize requests (N+1 prob). Cohesion is key for Free Tier.

## 4. Fetching & State
- **Boundaries**: Fetch only for **visible** UI. No "just in case" data.
- **Server-Only**: DB access, analytics, private envs MUST start with `import 'server-only'`.
- **Pagination**: MUST be real (`limit`/`offset`). No in-memory pagination.
- **Overfetching**: Query only what is needed. Create new specific queries if needed.
- **Input Validation**: **Zod** in Server is mandatory.
- **Mutations**: Use `useTransition` for Server Actions (standard).
- **Local State**: Use `useState` only for Auth/Login or client-only logic.

## 5. Types & Contracts
- **No `any`**: Strictly prohibited in boundary props (Server→Client), queries, and actions.
- **No Inline Domain Models**: Define explicit types for data props (`ClientDetail`, `HistoryRow`).
- **Co-location**: Keep types with their domain/usage.

## 6. HTML & Semantics
- Use semantic tags (`main`, `nav`, `button`).
- Accessible by default. No `div` for buttons.