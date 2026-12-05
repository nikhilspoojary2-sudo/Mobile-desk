# Mobiledesk — Project Analysis & Master Development Prompt

## 1. Complete Analysis of the `ref` Folder

The `ref` folder contains two foundational documents: `PROJECT_OVERVIEW.md` (business and functional requirements) and `DESIGN.md` (design system and UX blueprint).

### Business & Functional Overview (`PROJECT_OVERVIEW.md`)
* **Concept & Model:** **Mobiledesk** is a single-brand, B2C electronics and gadgets e-commerce store targeting young adults (18–35) across India (Pan-India intended coverage) in English and INR (₹).
* **Operations:** Products (initial target: 50–200) will be sourced from wholesalers/distributors, held in Mobiledesk's own inventory, packed internally, and shipped via third-party couriers.
* **Customer Features:** Product discovery, search with suggestions/filters/sorting, product variants, wishlists, guest and registered checkout (email/password + Google login), Razorpay payments (UPI, cards, net banking, wallets), live order tracking, ratings/reviews with customer photos, and WhatsApp/email/contact-form support.
* **Admin & Staff:** Role-based access control (Super Admin, Admin, Manager, Order Manager, Support Staff) with activity logs, inventory/low-stock alerts, promotions/coupons, GST-compliant invoicing, and sales/order/customer/revenue analytics.
* **Out of Initial Scope:** Multi-vendor marketplace, COD, EMI, international sales, mobile apps, and POS/warehouse systems.

### Design & UX Direction (`DESIGN.md`)
* **Aesthetic:** Dark premium technology showroom inspired by the NOVATEK reference screenshot (736 × 1307 px), adapted to Mobiledesk's own original brand identity.
* **Visual System:** Near-black/midnight-navy backgrounds (`#070B12`, `#0D131E`, `#111823`), electric-blue accents (`#2864F0`), crisp white/grey typography (Inter or Manrope recommended), and restrained radial blue glows behind hero/campaign imagery.
* **Homepage Rhythm:** Header → Product-led Hero → 4-item Trust Strip → Shop by Category (6 cards) → Featured Products (4-column desktop grid) → Brand Care/Protection Banner → 4 Secondary Benefit Cards → Complete Footer (added as a recommendation since it was not visible in the screenshot).
* **UX & Accessibility:** Mobile-first responsive design, 44 × 44 px minimum touch targets, keyboard navigation, `prefers-reduced-motion` support, and separate click targets for product navigation vs. quick-add.

---

## 2. Identified Gaps, Conflicts & Clarification Requirements

Before writing code, the following missing details and ambiguities must be resolved or explicitly treated as configurable placeholders:

| Category | Gap / Conflict | Impact |
| :--- | :--- | :--- |
| **Brand Assets** | Tagline, logo, domain name, and social links are undecided. | Blocks final header/footer branding and SEO canonical setup. |
| **Product Catalogue** | Exact categories, subcategories, brands, price ranges, warranty terms, and IMEI/serial tracking needs are not finalized. | Blocks final database attribute schemas and filter facets. |
| **Shipping & Delivery** | Courier partner/aggregator, free-shipping threshold, standard/express rates, delivery estimates, and serviceable PIN codes are undefined. | Blocks checkout shipping calculation and courier API integration. |
| **GST & Legal** | Legal entity name, registered address, verified GSTIN, HSN codes, and applicable GST rates are pending. | Blocks compliant PDF invoice generation. |
| **Payments** | COD, EMI, partial refunds, and Razorpay merchant account activation status are undecided. | Affects checkout payment options and refund workflows. |
| **Policies & Reviews** | 7-day return eligibility conditions, guest wishlist persistence, and verified-purchase review rules are unspecified. | Affects return-request validation and review moderation logic. |
| **Trust Strip Alignment** | `DESIGN.md` notes that the reference trust strip (e.g., 30-day returns, 24/7 support) must be rewritten to match Mobiledesk's actual policies (e.g., 7-day returns). | Prevents misleading storefront claims. |
| **Tech Stack** | Neither document specifies the frontend framework, backend, database, or hosting platform. | Must be decided in Phase 1 before scaffolding. |

---

## 3. Proposed Project Architecture & Development Phases

### Recommended Architecture
* **Frontend & Full-Stack Framework:** Next.js (App Router) with TypeScript and Tailwind CSS (ideal for SEO, SSR/ISR, and mobile-first responsive UI).
* **Database & Auth:** PostgreSQL with Prisma ORM (or Supabase) supporting relational inventory, variant SKUs, role-based access control, and Google + Email/Password authentication.
* **Payments & Integrations:** Razorpay (with server-side webhook/signature verification), PDF generation for GST invoices, and modular adapters for Email/WhatsApp notifications and third-party courier tracking.
* **Deployment:** GitHub + Vercel (with environment-based secrets).

### Development Phases
1. **Phase 1: Project Setup & Architecture** — Initialize repo, Next.js/TypeScript/Tailwind, database schema, `.ai/` memory system, and design tokens.
2. **Phase 2: Complete Admin Panel** — Super Admin dashboard, product/variant/SKU CRUD, category management, inventory & low-stock alerts, promotions/coupons, and analytics.
3. **Phase 3: Customer Website** — Dark-mode storefront, hero, category/product grids, search/filters/sorting, product detail pages, wishlist, cart drawer, streamlined guest/registered checkout, order tracking, and photo reviews.
4. **Phase 4: Staff Panel & Permissions** — Role-based access control (Admin, Manager, Order Manager, Support Staff), module-level permissions, and immutable activity logs.
5. **Phase 5: Payment Gateway, GST, Shipping & Business Settings** — Razorpay integration, GST-compliant PDF invoices (CGST/SGST/IGST), courier/tracking integration, return workflows, and Email/WhatsApp notifications.
6. **Phase 6: Testing, Security & Deployment** — End-to-end payment/inventory/auth testing, accessibility & responsive audits, security hardening, SEO (sitemap/metadata), and Vercel deployment.

---

## 4. Master Development Prompt

Copy and paste the prompt below to your AI coding agent:

```text
You are an expert Full-Stack Software Engineer and UI/UX Architect. Your task is to build **Mobiledesk**, a single-brand B2C electronics and gadgets e-commerce website targeting customers aged 18–35 across India (English, INR ₹).

### 1. Reference & Scope Rules
- Read `/ref/PROJECT_OVERVIEW.md` and `/ref/DESIGN.md` thoroughly before writing any code.
- **Do not assume unprovided business data.** For undecided items (GSTIN, HSN codes, courier partner, free-shipping threshold, exact categories/products, logo/tagline), build clean, configurable admin settings and realistic placeholder seed data clearly marked as placeholders.
- **Out of initial scope:** Multi-vendor marketplace, COD, EMI, international shipping, mobile apps, and POS integration. Do not build these.
- **Design System:** Implement the dark premium technology aesthetic from `DESIGN.md` (`#070B12` base, `#0D131E` elevated, `#111823` cards, `#2864F0` electric-blue accent, Inter/Manrope typography, 44×44px touch targets, `prefers-reduced-motion` support, and truthful trust/return copy). Replace all "NOVATEK" references with "Mobiledesk".

### 2. Mandatory `.ai/` Memory & Documentation System
Before writing application code, create an `.ai/` folder in the project root with these exact files:
- `PROJECT_CONTEXT.md` (complete project understanding)
- `CURRENT_STATE.md` (exact current status, completed work, remaining work, and precise next action)
- `PROGRESS.md` (completed and pending work)
- `TASKS.md` (task tracking by phase)
- `ARCHITECTURE.md` (tech stack and architectural decisions)
- `DATABASE_SCHEMA.md` (tables, relationships, migrations)
- `FILE_MAP.md` (important files and responsibilities)
- `DEVELOPMENT_LOG.md` (chronological history and changes)
- `BUGS_AND_ISSUES.md` (known errors and resolutions)
- `DECISIONS.md` (technical and product decisions)
- `TESTING.md` (testing status and results)
- `DEPLOYMENT.md` (GitHub, Vercel, and env configuration)
- `DEVELOPMENT_RULES.md` (coding standards and project rules)

**Maintenance Rule:** Update the relevant `.ai/` files immediately whenever a feature is completed, a file is created/modified, a database change is made, an error is fixed, or a decision is taken. `CURRENT_STATE.md` must always be accurate enough for a new AI agent to resume work with zero chat history.

### 3. Phased Development Plan
Execute strictly in phases. Do not skip ahead. Update `.ai/CURRENT_STATE.md` and `.ai/PROGRESS.md` at the end of each phase:

- **Phase 1: Project Setup & Architecture**
  - Initialize Next.js (App Router, TypeScript, Tailwind CSS), PostgreSQL + Prisma, and Auth (Email/Password + Google OAuth).
  - Configure design tokens from `DESIGN.md`, folder structure, and `.ai/` documentation.
- **Phase 2: Complete Admin Panel**
  - Super Admin dashboard (sales, orders, customers, revenue, low-stock alerts).
  - Product & Variant/SKU management, Category management, Inventory stock tracking, Promotions/Coupons, and Customer management.
- **Phase 3: Customer Website**
  - Responsive mobile-first dark storefront: Header, Hero, Trust Strip, Categories, Featured Products, Care/Protection Banner, Benefit Cards, Footer.
  - Search with suggestions, filters, sorting, Product Detail Pages, Wishlist, Cart Drawer, Streamlined Guest & Registered Checkout, Live Order Tracking, and Photo Reviews.
- **Phase 4: Staff Panel & Permissions**
  - Role-based access control for Super Admin, Admin, Manager, Order Manager, and Support Staff.
  - Module-level permission enforcement and sensitive-action activity logs.
- **Phase 5: Payment Gateway, GST, Shipping & Business Settings**
  - Razorpay integration (UPI, cards, net banking, wallets) with server-side signature/webhook verification.
  - GST-compliant PDF invoice generator (CGST/SGST/IGST), configurable shipping/courier tracking, 7-day return request workflow, and Email/WhatsApp notification hooks.
- **Phase 6: Testing, Security & Deployment**
  - Payment, inventory-deduction, auth, and RBAC testing; accessibility (WCAG contrast, keyboard focus) and mobile responsiveness audit; SEO (sitemap, metadata, structured data); and Vercel deployment readiness.

Start now by initializing the `.ai/` folder and completing **Phase 1: Project Setup & Architecture**.
```

---

## 5. `.ai` Documentation Structure & Maintenance Instructions

### File Responsibilities
* **`PROJECT_CONTEXT.md`**: High-level summary of Mobiledesk, target audience, scope boundaries, and design philosophy.
* **`CURRENT_STATE.md`**: Single source of truth for where work stopped, what is done, what is in progress, and the exact next command/task.
* **`PROGRESS.md` & `TASKS.md`**: Checklist of Phases 1–6 and granular task statuses.
* **`ARCHITECTURE.md` & `DATABASE_SCHEMA.md`**: Tech stack, API routes, Prisma models, and migration history.
* **`FILE_MAP.md`**: Directory tree mapping key components, services, and utilities.
* **`DEVELOPMENT_LOG.md`, `BUGS_AND_ISSUES.md`, `DECISIONS.md`**: Chronological changelog, bug root-causes/fixes, and architectural trade-offs.
* **`TESTING.md`, `DEPLOYMENT.md`, `DEVELOPMENT_RULES.md`**: Test coverage/results, Vercel/GitHub setup, and coding conventions.

### Maintenance Protocol
1. **Before starting a task:** Read `CURRENT_STATE.md` and `TASKS.md`.
2. **During development:** Log any schema changes in `DATABASE_SCHEMA.md`, new files in `FILE_MAP.md`, and errors in `BUGS_AND_ISSUES.md`.
3. **After completing a task/phase:** Update `PROGRESS.md`, append to `DEVELOPMENT_LOG.md`, and rewrite `CURRENT_STATE.md` with the exact next action.