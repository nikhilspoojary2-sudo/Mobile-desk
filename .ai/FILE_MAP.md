# FILE_MAP.md — Mobiledesk

## Root Files
- `database_setup.sql` — Phase 1 consolidated Supabase/PostgreSQL schema
- `phase3_staff_migration.sql` — Phase 3 Staff Panel, granular RLS, `user_permissions`, `staff_tasks`, `support_tickets`, and RPCs
- `package.json`, `vite.config.js`, `index.html`, `.env`, `.env.example`, `.gitignore`

## Contexts & Utilities (`src/`)
- `src/App.jsx` — Storefront (`/`), Admin (`/admin/*`), and Staff (`/staff/*`) routes + `ProtectedAdminRoute` & `ProtectedStaffRoute`
- `src/context/AuthContext.jsx` — Supabase Auth, staff verification (`account_type`, `status`), effective permissions (`hasPermission`, `permissions`)
- `src/context/StoreContext.jsx` — Cart, Wishlist, Coupons, and public Store Settings
- `src/lib/supabase.js`, `src/lib/format.js`, `src/lib/audit.js`, `src/lib/permissions.js` (permission catalog, role defaults, data masking helpers)

## Customer Storefront (`src/components/store/` & `src/pages/store/`)
- `src/components/store/StoreLayout.jsx`, `StoreHeader.jsx`, `CartDrawer.jsx`, `StoreFooter.jsx`, `ProductCard.jsx`
- `src/pages/store/HomePage.jsx` — Hero, Trust Strip, Categories, Featured, Care Banner, New Arrivals, Benefits
- `src/pages/store/ShopPage.jsx` — Search, category/brand/price/stock/deals filters, sorting
- `src/pages/store/CategoriesPage.jsx` — Category & subcategory directory
- `src/pages/store/ProductDetailPage.jsx` — Gallery + lightbox, variants, GST breakdown, specs, photo reviews
- `src/pages/store/WishlistPage.jsx`, `CartPage.jsx`
- `src/pages/store/CheckoutPage.jsx` — Guest & registered checkout via `place_customer_order` RPC
- `src/pages/store/OrderConfirmationPage.jsx`, `TrackOrderPage.jsx`
- `src/pages/store/CustomerAuthPage.jsx`, `AccountPage.jsx`, `SupportPage.jsx`

## Admin Panel (`src/pages/` & `src/components/layout/AdminLayout.jsx`)
- Mounted at `/admin/*` (`LoginPage`, `DashboardPage`, `ProductsPage`, `TaxonomyPage`, `DealersPage`, `InventoryPage`, `OrdersPage`, `CustomersPage`, `CouponsPage`, `BannersPage`, `StaffPage`, `SettingsPage`, `LogsPage`)
- `src/pages/StaffPage.jsx` — Enhanced with Staff Directory, Individual Permission Overrides (`user_permissions`), Role Matrix (`role_permissions`), Task Assignment, and 30-day Performance & Logs

## Staff Panel (`src/pages/staff/` & `src/components/staff/StaffLayout.jsx`)
- Mounted at `/staff/*` with permission-gated sidebar & route guards:
  - `src/pages/staff/StaffLoginPage.jsx` (`/staff/login`)
  - `src/pages/staff/StaffDashboardPage.jsx` (`/staff`)
  - `src/pages/staff/StaffOrdersPage.jsx` (`/staff/orders`)
  - `src/pages/staff/StaffInventoryPage.jsx` (`/staff/inventory`)
  - `src/pages/staff/StaffSupportPage.jsx` (`/staff/support`)
  - `src/pages/staff/StaffTasksPage.jsx` (`/staff/tasks`)
  - `src/pages/staff/StaffNotificationsPage.jsx` (`/staff/notifications`)
  - `src/pages/staff/StaffActivityPage.jsx` (`/staff/activity`)
  - `src/pages/staff/StaffProfilePage.jsx` (`/staff/profile`)
