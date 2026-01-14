---
trigger: model_decision
description: Apply when working with UI, CSS, Tailwind, components, themes, or responsive design.
---

# 🎨 Styling Rules

## 📍 Context & Key Files
- **Components**: `src/core/ui/` (Shadcn/Radix)
- **Global Styles**: `src/app/globals.css`
- **Config**: `tailwind.config.ts`

## 1. Tailwind CSS
- The **ONLY** styling solution.
- Prioritize readability over micro-optimizations.
- **Extraction**: Extract components (shadcn/ui) instead of `@apply`.

## 2. Accessibility (Non-negotiable)
- Semantic HTML (`button` vs `div`).
- ARIA roles where applicable.
- Focus management.

## 3. Loading States
- **Components**: MUST use `LoadingButton` for async actions.
- **No Manual Spinners**: Do not manually inject `Loader2`.
- **Feedback**: Use `loadingText` prop for long operations.