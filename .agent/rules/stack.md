---
trigger: model_decision
description: Apply when choosing libraries, APIs, patterns, or implementations that depend on framework or dependency versions. Provides stack awareness to avoid incompatible or outdated solutions.
---

## Stack Context (Source of Truth)

Este proyecto usa el siguiente stack principal.
El agente **DEBE** asumir estas versiones al proponer soluciones.

### Framework
- Next.js 16 (App Router, React Server Components first)
- React 19
- TypeScript 5

### Data & Validation
- Prisma 7
- Zod 4
- nuqs 2 (solo para URL state en cliente)

### Forms & UI Infra
- react-hook-form 7 + @hookform/resolvers
- Radix UI (headless components)
- Tailwind CSS 4

### AUTH & DB
- Better Auth (v1.4.5)
- PostgreSQL (pg)

### Principios derivados del stack
- Server-first architecture
- Fetching en Server Components
- Validación en server con Zod
- Cliente como consumidor de datos

Si una solución depende de una API introducida
en una versión posterior del stack,
el agente DEBE justificarlo explícitamente.