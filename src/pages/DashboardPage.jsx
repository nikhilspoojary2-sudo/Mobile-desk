import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  IndianRupee,
  ShoppingBag,
  Users,
  AlertTriangle,
  TrendingUp,
  Clock,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { formatINR, formatDate } from "../lib/format";
import { PageHeader, Card, Badge } from "../components/ui/UiPrimitives";

const STATUS_TONE = {
  order_placed: "info",
  payment_confirmed: "info",
  processing: "warning",
  packed: "warning",
  shipped: "info",
  out_for_delivery: "info",
  delivered: "success",
  cancelled: "danger",
  return_requested: "warning",
  refunded: "neutral",
};

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    revenue: 0,
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    customerCount: 0,
  });
  const [lowStock, setLowStock] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const [
          { data: orders },
          { count: customerCount },
          { data: variants },
          { data: orderItems },
        ] = await Promise.all([
          supabase
            .from("orders")
            .select("id, order_number, status, payment_status, total_amount, created_at, customers(full_name)")
            .order("created_at", { ascending: false }),
          supabase.from("customers").select("id", { count: "exact", head: true }),
          supabase
            .from("product_variants")
            .select("id, sku, variant_name, stock_qty, low_stock_threshold, products(name)")
            .eq("is_active", true),
          supabase
            .from("order_items")
            .select("product_name_snapshot, sku_snapshot, quantity, line_total"),
        ]);

        const allOrders = orders ?? [];
        const revenue = allOrders
          .filter((o) => o.status !== "cancelled" && o.status !== "refunded")
          .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

        const pendingOrders = allOrders.filter((o) =>
          ["order_placed", "payment_confirmed", "processing", "packed", "shipped", "out_for_delivery"].includes(o.status)
        ).length;
        const completedOrders = allOrders.filter((o) => o.status === "delivered").length;
        const cancelledOrders = allOrders.filter((o) => o.status === "cancelled").length;

        setStats({
          revenue,
          totalOrders: allOrders.length,
          pendingOrders,
          completedOrders,
          cancelledOrders,
          customerCount: customerCount ?? 0,
        });

        setRecentOrders(allOrders.slice(0, 6));

        const low = (variants ?? []).filter(
          (v) => v.stock_qty <= v.low_stock_threshold
        );
        setLowStock(low.slice(0, 8));

        // Aggregate best-selling products from order_items
        const agg = {};
        for (const item of orderItems ?? []) {
          const key = item.sku_snapshot || item.product_name_snapshot;
          if (!agg[key]) {
            agg[key] = {
              name: item.product_name_snapshot,
              sku: item.sku_snapshot,
              units: 0,
              revenue: 0,
            };
          }
          agg[key].units += Number(item.quantity || 0);
          agg[key].revenue += Number(item.line_total || 0);
        }
        setBestSellers(
          Object.values(agg)
            .sort((a, b) => b.units - a.units)
            .slice(0, 5)
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  return (
    <div>
      <PageHeader
        title="Business Dashboard"
        description="Real-time overview of Mobiledesk sales, orders, customers, and inventory alerts."
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-border bg-surface" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                  Total Revenue
                </p>
                <IndianRupee className="h-4 w-4 text-accent" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-text-primary">
                {formatINR(stats.revenue)}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Excludes cancelled &amp; refunded orders
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                  Total Orders
                </p>
                <ShoppingBag className="h-4 w-4 text-info" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-text-primary">
                {stats.totalOrders}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                {stats.pendingOrders} active · {stats.completedOrders} delivered · {stats.cancelledOrders} cancelled
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                  Customers
                </p>
                <Users className="h-4 w-4 text-success" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-text-primary">
                {stats.customerCount}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Registered &amp; guest buyers
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                  Low-Stock Alerts
                </p>
                <AlertTriangle className="h-4 w-4 text-warning" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-text-primary">
                {lowStock.length}
              </p>
              <Link to="/inventory" className="mt-1 inline-block text-xs font-medium text-info hover:underline">
                Manage stock levels →
              </Link>
            </Card>
          </div>

          {/* Middle Grid: Recent Orders & Best Sellers */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-bold">
                  <Clock className="h-4 w-4 text-info" />
                  Recent Orders
                </h2>
                <Link to="/orders" className="text-xs font-semibold text-info hover:underline">
                  View all
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <p className="py-6 text-sm text-text-muted">No orders recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-text-muted">
                      <tr>
                        <th className="pb-2.5 pr-4">Order</th>
                        <th className="pb-2.5 pr-4">Customer</th>
                        <th className="pb-2.5 pr-4">Status</th>
                        <th className="pb-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-3 pr-4 font-medium text-text-primary">
                            {o.order_number}
                            <div className="text-[11px] text-text-muted">{formatDate(o.created_at)}</div>
                          </td>
                          <td className="py-3 pr-4 text-text-secondary">
                            {o.customers?.full_name || "Guest"}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge tone={STATUS_TONE[o.status] || "neutral"}>
                              {o.status.replace(/_/g, " ")}
                            </Badge>
                          </td>
                          <td className="py-3 text-right font-semibold text-text-primary">
                            {formatINR(o.total_amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-bold">
                  <TrendingUp className="h-4 w-4 text-success" />
                  Best-Selling Products
                </h2>
              </div>
              {bestSellers.length === 0 ? (
                <p className="py-6 text-sm text-text-muted">No sales items recorded yet.</p>
              ) : (
                <ul className="divide-y divide-border/60">
                  {bestSellers.map((item) => (
                    <li key={item.sku} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-medium text-text-primary">{item.name}</p>
                        <p className="text-xs text-text-muted">SKU: {item.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-text-primary">
                          {item.units} sold
                        </p>
                        <p className="text-xs text-text-secondary">{formatINR(item.revenue)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {/* Low Stock Table */}
          <Card className="mt-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold">
                <AlertTriangle className="h-4 w-4 text-warning" />
                Low-Stock Variants
              </h2>
              <Link to="/inventory" className="text-xs font-semibold text-info hover:underline">
                Receive stock →
              </Link>
            </div>
            {lowStock.length === 0 ? (
              <p className="text-sm text-text-muted">All active variants are above threshold.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase text-text-muted">
                    <tr>
                      <th className="pb-2.5 pr-4">Product</th>
                      <th className="pb-2.5 pr-4">SKU</th>
                      <th className="pb-2.5 pr-4">Stock</th>
                      <th className="pb-2.5">Threshold</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {lowStock.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2.5 pr-4 font-medium text-text-primary">
                          {v.products?.name} — {v.variant_name}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-text-secondary">
                          {v.sku}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge tone={v.stock_qty === 0 ? "danger" : "warning"}>
                            {v.stock_qty} left
                          </Badge>
                        </td>
                        <td className="py-2.5 text-text-secondary">{v.low_stock_threshold}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
