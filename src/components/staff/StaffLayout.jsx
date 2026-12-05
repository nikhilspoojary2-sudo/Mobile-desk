import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  Warehouse,
  Headphones,
  ClipboardCheck,
  Bell,
  History,
  UserCircle,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

const STAFF_NAV_ITEMS = [
  {
    to: "/staff",
    label: "Dashboard",
    icon: LayoutDashboard,
    permissions: ["dashboard.view"],
  },
  {
    to: "/staff/orders",
    label: "Orders & Shipments",
    icon: ShoppingBag,
    permissions: ["orders.view", "orders.update_status", "orders.manage_shipment", "orders.manage"],
  },
  {
    to: "/staff/inventory",
    label: "Inventory & Products",
    icon: Warehouse,
    permissions: ["inventory.view", "inventory.adjust", "inventory.manage", "products.view", "products.edit"],
  },
  {
    to: "/staff/support",
    label: "Support & Customers",
    icon: Headphones,
    permissions: ["support.view", "support.reply", "customers.view"],
  },
  {
    to: "/staff/tasks",
    label: "Assigned Tasks",
    icon: ClipboardCheck,
    permissions: ["tasks.view", "tasks.manage"],
  },
  {
    to: "/staff/notifications",
    label: "Notifications",
    icon: Bell,
    permissions: ["notifications.view", "notifications.manage"],
  },
  {
    to: "/staff/activity",
    label: "Activity & Performance",
    icon: History,
    permissions: ["activity.view_own", "activity.view_all", "logs.view"],
  },
  {
    to: "/staff/profile",
    label: "My Profile",
    icon: UserCircle,
    permissions: null,
  },
];

export default function StaffLayout() {
  const { user, profile, staffMember, role, hasRole, hasPermission, signOut } = useAuth();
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

  const visibleNav = STAFF_NAV_ITEMS.filter(
    (item) => !item.permissions || hasPermission(item.permissions)
  );

  const handleSignOut = async () => {
    await signOut();
    navigate("/staff/login");
  };

  return (
    <div className="flex min-h-screen bg-bg text-text-primary">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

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
                Staff Workspace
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

        <nav aria-label="Staff navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/staff"}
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
                {item.to === "/staff/notifications" && unreadCount > 0 && (
                  <span className="rounded-full bg-danger px-2 py-0.5 text-[11px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-border p-4">
          <div className="rounded-xl border border-border bg-surface p-3">
            <p className="truncate text-sm font-semibold text-text-primary">
              {profile?.full_name || user?.email}
            </p>
            <p className="mt-0.5 text-xs capitalize text-info">
              {role?.replace(/_/g, " ")}
              {staffMember?.department ? ` · ${staffMember.department}` : ""}
            </p>
          </div>

          {hasRole(["super_admin", "admin"]) && (
            <Link
              to="/admin"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-accent/40 bg-accent-soft/40 px-4 text-xs font-semibold text-info transition-colors hover:bg-accent-soft"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Switch to Admin Console
            </Link>
          )}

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
            Mobiledesk Operations · Role-Gated Staff Portal
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/staff/notifications"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-secondary hover:text-text-primary"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-danger" />
              )}
            </NavLink>
            <NavLink
              to="/staff/profile"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-secondary hover:text-text-primary"
              aria-label="My Profile"
            >
              <UserCircle className="h-5 w-5" />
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
