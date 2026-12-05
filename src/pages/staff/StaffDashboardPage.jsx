import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  AlertTriangle,
  Headphones,
  ClipboardCheck,
  ArrowRight,
  Clock,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatINR } from "../../lib/format";
import { PageHeader, Card, Badge } from "../../components/ui/UiPrimitives";

export default function StaffDashboardPage() {
  const { user, profile, staffMember, role, hasPermission } = useAuth();
  const [stats, setStats] = useState({
    pendingOrders: 0,
    lowStockCount: 0,
    openTickets: 0,
    myPendingTasks: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const promises = [];

        if (hasPermission(["orders.view", "orders.update_status", "orders.manage"])) {
          promises.push(
            supabase
              .from("orders")
              .select("id, order_number, status, total_amount, created_at")
              .in("status", ["order_placed", "payment_confirmed", "processing", "packed"])
              .order("created_at", { ascending: false })
              .limit(6)
          );
        } else {
          promises.push(Promise.resolve({ data: [] }));
        }

        if (hasPermission(["inventory.view", "inventory.adjust", "inventory.manage"])) {
          promises.push(
            supabase
              .from("product_variants")
              .select("id, stock_qty, low_stock_threshold")
          );
        } else {
          promises.push(Promise.resolve({ data: [] }));
        }

        if (hasPermission(["support.view", "support.reply"])) {
          promises.push(
            supabase
              .from("support_tickets")
              .select("id", { count: "exact", head: true })
              .in("status", ["open", "in_progress"])
          );
        } else {
          promises.push(Promise.resolve({ count: 0 }));
        }

        if (staffMember?.id) {
          promises.push(
            supabase
              .from("staff_tasks")
              .select("*")
              .eq("assigned_to", staffMember.id)
              .in("status", ["pending", "in_progress"])
              .order("created_at", { ascending: false })
              .limit(5)
          );
        } else {
          promises.push(Promise.resolve({ data: [] }));
        }

        if (user?.id) {
          promises.push(
            supabase
              .from("activity_logs")
              .select("*")
              .eq("actor_id", user.id)
              .order("created_at", { ascending: false })
              .limit(6)
          );
        } else {
          promises.push(Promise.resolve({ data: [] }));
        }

        const [ordersRes, variantsRes, ticketsRes, tasksRes, logsRes] = await Promise.all(promises);
        if (!active) return;

        const lowStock = (variantsRes.data ?? []).filter(
          (v) => v.stock_qty <= (v.low_stock_threshold ?? 5)
        ).length;

        setRecentOrders(ordersRes.data ?? []);
        setMyTasks(tasksRes.data ?? []);
        setRecentActivity(logsRes.data ?? []);
        setStats({
          pendingOrders: (ordersRes.data ?? []).length,
          lowStockCount: lowStock,
          openTickets: ticketsRes.count ?? 0,
          myPendingTasks: (tasksRes.data ?? []).length,
        });
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [hasPermission, staffMember?.id, user?.id]);

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${profile?.full_name || "Team Member"}`}
        description={`Role: ${role?.replace(/_/g, " ") || "Staff"}${
          staffMember?.department ? ` · ${staffMember.department}` : ""
        }. Here is your operational queue for today.`}
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading workspace summary...</p>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {hasPermission(["orders.view", "orders.update_status", "orders.manage"]) && (
              <Link to="/staff/orders" className="block">
                <Card className="transition-colors hover:border-border-strong">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Orders to Pack / Ship
                    </span>
                    <ShoppingBag className="h-5 w-5 text-info" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-text-primary">
                    {stats.pendingOrders}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-info">
                    Open fulfillment queue <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                </Card>
              </Link>
            )}

            {hasPermission(["inventory.view", "inventory.adjust", "inventory.manage"]) && (
              <Link to="/staff/inventory" className="block">
                <Card className="transition-colors hover:border-border-strong">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Low-Stock Alerts
                    </span>
                    <AlertTriangle className="h-5 w-5 text-warning" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-warning">
                    {stats.lowStockCount}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-text-secondary">
                    Review stock levels <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                </Card>
              </Link>
            )}

            {hasPermission(["support.view", "support.reply"]) && (
              <Link to="/staff/support" className="block">
                <Card className="transition-colors hover:border-border-strong">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Open Support Tickets
                    </span>
                    <Headphones className="h-5 w-5 text-accent" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-bold text-text-primary">
                    {stats.openTickets}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-info">
                    Handle customer enquiries <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                </Card>
              </Link>
            )}

            <Link to="/staff/tasks" className="block">
              <Card className="transition-colors hover:border-border-strong">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    My Active Tasks
                  </span>
                  <ClipboardCheck className="h-5 w-5 text-success" />
                </div>
                <p className="mt-3 font-display text-3xl font-bold text-text-primary">
                  {stats.myPendingTasks}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-text-secondary">
                  View assigned tasks <ArrowRight className="h-3.5 w-3.5" />
                </p>
              </Card>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* My Tasks */}
            <Card className="lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-text-primary">
                  Assigned Tasks
                </h2>
                <Link to="/staff/tasks" className="text-xs font-semibold text-info hover:underline">
                  View all
                </Link>
              </div>
              {myTasks.length === 0 ? (
                <p className="text-sm text-text-muted">No pending tasks assigned to you.</p>
              ) : (
                <ul className="divide-y divide-border/60">
                  {myTasks.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-semibold text-text-primary">{t.title}</p>
                        {t.due_date && (
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-text-muted">
                            <Clock className="h-3 w-3" /> Due {formatDate(t.due_date)}
                          </p>
                        )}
                      </div>
                      <Badge tone={t.priority === "urgent" || t.priority === "high" ? "danger" : "warning"}>
                        {t.priority}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Recent Personal Activity */}
            <Card className="lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-text-primary">
                  Your Recent Activity
                </h2>
                <Link to="/staff/activity" className="text-xs font-semibold text-info hover:underline">
                  Full history
                </Link>
              </div>
              {recentActivity.length === 0 ? (
                <p className="text-sm text-text-muted">No recent actions logged yet.</p>
              ) : (
                <ul className="divide-y divide-border/60">
                  {recentActivity.map((log) => (
                    <li key={log.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-mono text-xs text-info">{log.action}</p>
                        <p className="text-xs text-text-secondary">
                          {log.entity_type} {log.entity_id ? `#${log.entity_id.slice(0, 8)}` : ""}
                        </p>
                      </div>
                      <span className="text-xs text-text-muted">{formatDate(log.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {hasPermission(["orders.view", "orders.update_status", "orders.manage"]) &&
            recentOrders.length > 0 && (
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-text-primary">
                    Pending Fulfillment Queue
                  </h2>
                  <Link to="/staff/orders" className="text-xs font-semibold text-info hover:underline">
                    Manage orders
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-text-muted">
                      <tr>
                        <th className="pb-2 pr-4">Order #</th>
                        <th className="pb-2 pr-4">Status</th>
                        <th className="pb-2 pr-4">Amount</th>
                        <th className="pb-2 text-right">Placed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2.5 pr-4 font-mono font-semibold text-text-primary">
                            {o.order_number}
                          </td>
                          <td className="py-2.5 pr-4">
                            <Badge tone="warning">{o.status.replace(/_/g, " ")}</Badge>
                          </td>
                          <td className="py-2.5 pr-4 font-semibold">{formatINR(o.total_amount)}</td>
                          <td className="py-2.5 text-right text-xs text-text-muted">
                            {formatDate(o.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
        </div>
      )}
    </div>
  );
}
