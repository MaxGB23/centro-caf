---
trigger: model_decision
description: Apply when choosing libraries, APIs, patterns, or looking up framework/dependency versions.
---

# 🛠️ Stack Context

## Versions (Source of Truth)
- **Framework**: Next.js 16 (App Router, RSC First), React 19, TS 5.
- **Data**: Prisma 7, Zod 4.
- **Forms**: react-hook-form 7 + resolvers.
- **UI**: Tailwind CSS 4, Shadcn UI, Radix UI.
- **Components**: @tanstack/react-table 8 (Tables), recharts 2 (Charts), vaul 1 (Drawers), sonner 2 (Toasts), @dnd-kit 6 (Drag & Drop).
- **Icons**: lucide-react, @tabler/icons-react.
- **Dates**: date-fns 4.
- **Auth**: Better Auth (v1.4.5), PostgreSQL.
- **Tooling**: Biome 2 (Linter & Formatter), TSX (Script runner).

## Principles
- **Server-First**: Validate and fetch on server.
- **Client**: Consumer of validated data.
- **Url State**: `nuqs` 2 (Client sync only).

## Infrastructure
- **Hosting**: Vercel (PaaS).
- **Database**: Neon (PostgreSQL).

