# ARCHITECTURE.md — Mobiledesk

## Phase 1 Tech Stack (Admin Panel & Database)
- **Frontend:** React 19 + Vite 6 + JavaScript (ES6+, no TypeScript) + React Router v7
- **Styling:** Tailwind CSS v4 + CSS custom properties for `DESIGN.md` tokens
- **Backend / BaaS:** Supabase (PostgreSQL, Supabase Auth, Supabase Storage, Row Level Security)
- **Icons:** `lucide-react`

## Security & Access Control
- Supabase Auth handles staff authentication (`signInWithPassword`).
- `staff_members` table maps `auth.users` (`profiles`) to `super_admin`, `admin`, `manager`, `order_manager`, or `support_staff`.
- RLS helper functions `is_admin_or_staff()` and `has_role(allowed_roles)` enforce server-side access control on all tables and storage buckets.
- Sensitive admin actions are recorded in `activity_logs` via `src/lib/audit.js`.
