import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  Warehouse,
  ShoppingBag,
  CreditCard,
  Users,
  TicketPercent,
  Image as ImageIcon,
  UserCog,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, roles: ["super_admin", "admin", "manager", "order_manager", "support_staff"] },
  { to: "/admin/products", label: "Products & Variants", icon: Package, roles: ["super_admin", "admin", "manager"] },
  { to: "/admin/taxonomy", label: "Brands & Categories", icon: Tags, roles: ["super_admin", "admin", "manager"] },
  { to: "/admin/dealers", label: "Dealers / Suppliers", icon: Truck, roles: ["super_admin", "admin", "manager"] },
  { to: "/admin/inventory", label: "Inventory & Stock", icon: Warehouse, roles: ["super_admin", "admin", "manager", "order_manager"] },
  { to: "/admin/orders", label: "Orders & Invoices", icon: ShoppingBag, roles: ["super_admin", "admin", "manager", "order_manager", "support_staff"] },
  { to: "/admin/payments", label: "Payments & Refunds", icon: CreditCard, roles: ["super_admin", "admin", "manager"] },
  { to: "/admin/customers", label: "Customers", icon: Users, roles: ["super_admin", "admin", "manager", "order_manager", "support_staff"] },
  { to: "/admin/coupons", label: "Coupons & Promos", icon: TicketPercent, roles: ["super_admin", "admin", "manager"] },
  { to: "/admin/banners", label: "Banners & Content", icon: ImageIcon, roles: ["super_admin", "admin", "manager"] },
  { to: "/admin/staff", label: "Staff & Permissions", icon: UserCog, roles: ["super_admin", "admin"] },
  { to: "/admin/settings", label: "GST & Store Settings", icon: Settings, roles: ["super_admin", "admin"] },
  { to: "/admin/logs", label: "Notifications & Logs", icon: Bell, roles: ["super_admin", "admin", "manager", "order_manager", "support_staff"] },
];

export default function AdminLayout() {
  const { user, profile, role, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("is_read", false)
      .then(({ count }) => {
        if (active && typeof count === "number") setUnreadCount(count);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleNav = NAV_ITEMS.filter((item) => hasRole(item.roles));

  const handleSignOut = async () => {
    await signOut();
    navigate("/admin/login");
  };

  return (
    <div className="flex min-h-screen bg-bg text-text-primary">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-bg-elevated transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[68px] items-center justify-between border-b border-border px-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-display text-sm font-bold text-white">
              M
            </span>
            <div>
              <p className="font-display text-base font-bold leading-none text-text-primary">
                Mobiledesk
              </p>
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-info">
                Admin Console
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/admin"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-accent text-white"
                      : "text-text-secondary hover:bg-surface hover:text-text-primary"
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </span>
                {item.to === "/admin/logs" && unreadCount > 0 && (
                  <span className="rounded-full bg-danger px-2 py-0.5 text-[11px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <div className="mb-3 rounded-xl border border-border bg-surface p-3">
            <p className="truncate text-sm font-semibold text-text-primary">
              {profile?.full_name || user?.email}
            </p>
            <p className="mt-0.5 text-xs capitalize text-info">
              {role?.replace("_", " ")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-border bg-bg px-4 text-sm font-semibold text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-border bg-bg-elevated/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-primary lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden text-xs font-medium text-text-muted sm:block">
            Mobiledesk India · Single-Brand B2C Electronics Admin
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/admin/logs"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-secondary hover:text-text-primary"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-danger" />
              )}
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1360px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
