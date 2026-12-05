# DECISIONS.md — Mobiledesk

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-12-04 | Next.js (App Router) + TypeScript + Tailwind CSS | Ideal for SEO, SSR/ISR, mobile-first storefront, and full-stack API routes. |
| 2026-12-04 | PostgreSQL + Prisma ORM | Relational integrity for inventory, variant SKUs, orders, and RBAC. |
| 2026-12-04 | Auth.js v5 (Credentials + Google OAuth) | Supports both email/password and Google login with JWT/DB session & role claims. |
| 2026-12-04 | Inter + Manrope fonts via `next/font/google` | Matches `DESIGN.md` typography recommendations with zero layout shift. |
| 2026-12-04 | Configurable `StoreSetting` table for undecided business data | Keeps GSTIN, HSN, shipping threshold, courier partner, and policies configurable without hardcoding. |
