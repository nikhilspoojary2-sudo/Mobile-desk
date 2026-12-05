import { useEffect, useState } from "react";
import { Eye, ShoppingBag, FileText } from "lucide-react";
import { supabase } from "../lib/supabase";
import { formatINR, formatDate } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { PageHeader, Card, Badge, Button, Select, Input, Modal, EmptyState } from "../components/ui/UiPrimitives";

const ORDER_STATUSES = [
  "order_placed",
  "payment_confirmed",
  "processing",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "return_requested",
  "refunded",
];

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

export default function OrdersPage() {
  const { user, role } = useAuth();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [courierPartner, setCourierPartner] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [statusComment, setStatusComment] = useState("");
  const [saving, setSaving] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("orders")
      .select("*, customers(full_name, email, phone), order_items(*), gst_invoices(*), order_status_history(*)")
      .order("created_at", { ascending: false });
    setOrders(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const openOrder = (order) => {
    setSelectedOrder(order);
    setNewStatus(order.status);
    setCourierPartner(order.courier_partner || "");
    setTrackingNumber(order.tracking_number || "");
    setStatusComment("");
  };

  const updateOrderStatus = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const oldStatus = selectedOrder.status;
      const { error } = await supabase
        .from("orders")
        .update({
          status: newStatus,
          courier_partner: courierPartner.trim() || null,
          tracking_number: trackingNumber.trim() || null,
        })
        .eq("id", selectedOrder.id);
      if (error) throw error;

      if (oldStatus !== newStatus || statusComment.trim()) {
        await supabase.from("order_status_history").insert({
          order_id: selectedOrder.id,
          old_status: oldStatus,
          new_status: newStatus,
          comment: statusComment.trim() || null,
          changed_by: user?.id ?? null,
        });
      }

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: "update_order_status",
        entityType: "order",
        entityId: selectedOrder.id,
        details: { order_number: selectedOrder.order_number, oldStatus, newStatus },
      });

      setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filtered =
    statusFilter === "all" ? orders : orders.filter((o) => o.status === statusFilter);

  return (
    <div>
      <PageHeader
        title="Orders & GST Invoices"
        description="Process orders, update shipment tracking, and inspect point-in-time GST invoice snapshots."
        actions={
          <Select
            id="order-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
            ))}
          </Select>
        }
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading orders...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders found"
          description="Orders placed in the store will appear here with full GST & item snapshots."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-muted">
                <tr>
                  <th className="pb-3 pr-4">Order #</th>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Payment</th>
                  <th className="pb-3 pr-4">Total</th>
                  <th className="pb-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4 font-semibold text-text-primary">
                      {o.order_number}
                      <div className="text-xs font-normal text-text-muted">{formatDate(o.created_at)}</div>
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">
                      <div>{o.customers?.full_name || "Guest"}</div>
                      <div className="text-xs text-text-muted">{o.customers?.email || "—"}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={STATUS_TONE[o.status] || "neutral"}>{o.status.replace(/_/g, " ")}</Badge>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={o.payment_status === "successful" ? "success" : "warning"}>
                        {o.payment_status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-text-primary">{formatINR(o.total_amount)}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openOrder(o)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3.5 text-xs font-semibold text-text-primary hover:border-border-strong"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.order_number || ""}`}
        maxWidth="max-w-3xl"
      >
        {selectedOrder && (
          <div className="space-y-6 text-sm">
            {/* Items Snapshot */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
                Line Items (Point-in-Time Snapshot)
              </h3>
              <div className="divide-y divide-border rounded-xl border border-border bg-bg-elevated">
                {(selectedOrder.order_items ?? []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3">
                    <div>
                      <p className="font-semibold text-text-primary">{item.product_name_snapshot}</p>
                      <p className="text-xs text-text-muted">
                        SKU: {item.sku_snapshot} · HSN: {item.hsn_code_snapshot || "—"} · GST {item.gst_rate_snapshot}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-text-primary">
                        {item.quantity} × {formatINR(item.unit_price)}
                      </p>
                      <p className="text-xs text-text-secondary">{formatINR(item.line_total)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* GST & Totals Summary */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-bg-elevated p-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase text-text-muted">
                  <FileText className="h-3.5 w-3.5" /> Tax &amp; Invoice Summary
                </h3>
                <div className="space-y-1 text-xs text-text-secondary">
                  <p>Subtotal: {formatINR(selectedOrder.subtotal)}</p>
                  <p>Discount: -{formatINR(selectedOrder.discount_amount)}</p>
                  <p>Shipping: {formatINR(selectedOrder.shipping_charge)}</p>
                  <p>CGST: {formatINR(selectedOrder.cgst_amount)} · SGST: {formatINR(selectedOrder.sgst_amount)} · IGST: {formatINR(selectedOrder.igst_amount)}</p>
                  <p className="pt-1 text-sm font-bold text-text-primary">
                    Total: {formatINR(selectedOrder.total_amount)}
                  </p>
                  {selectedOrder.gst_invoices?.[0] && (
                    <p className="pt-1 font-mono text-info">
                      Invoice #: {selectedOrder.gst_invoices[0].invoice_number}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-bg-elevated p-4">
                <h3 className="mb-2 text-xs font-semibold uppercase text-text-muted">
                  Shipping Address Snapshot
                </h3>
                <pre className="whitespace-pre-wrap font-sans text-xs text-text-secondary">
                  {JSON.stringify(selectedOrder.shipping_address_snapshot, null, 2)}
                </pre>
              </div>
            </div>

            {/* Update Status Form */}
            <form onSubmit={updateOrderStatus} className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <Select
                id="ord-status"
                label="Order Status"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                ))}
              </Select>
              <Input
                id="ord-courier"
                label="Courier Partner"
                value={courierPartner}
                onChange={(e) => setCourierPartner(e.target.value)}
              />
              <Input
                id="ord-track"
                label="Tracking Number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
              />
              <Input
                id="ord-comment"
                label="Status History Note"
                value={statusComment}
                onChange={(e) => setStatusComment(e.target.value)}
                placeholder="e.g. Packed & handed to courier"
              />
              <div className="sm:col-span-2 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setSelectedOrder(null)}>Close</Button>
                <Button type="submit" disabled={saving}>{saving ? "Updating..." : "Update Order"}</Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
