import { useEffect, useMemo, useState } from "react";
import { PackageCheck, Printer, Search, Truck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatINR } from "../../lib/format";
import { maskEmail, maskPhone } from "../../lib/permissions";
import { logActivity } from "../../lib/audit";
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Input,
  Select,
  Modal,
  EmptyState,
} from "../../components/ui/UiPrimitives";

const STAFF_ORDER_STATUSES = [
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

export default function StaffOrdersPage() {
  const { user, role, hasPermission } = useAuth();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [courierPartner, setCourierPartner] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const canUpdateStatus = hasPermission(["orders.update_status", "orders.manage"]);
  const canManageShipment = hasPermission(["orders.manage_shipment", "orders.manage"]);
  const canViewSensitive = hasPermission("customers.view_sensitive");

  const loadOrders = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("orders")
      .select("*, customers(full_name, email, phone), order_items(*), order_status_history(*)")
      .order("created_at", { ascending: false })
      .limit(100);
    setOrders(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setNewStatus(order.status);
    setCourierPartner(order.courier_partner || "");
    setTrackingNumber(order.tracking_number || "");
    setTrackingUrl(order.tracking_url || "");
    setComment("");
  };

  const handleSaveOrder = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const targetStatus = canUpdateStatus ? newStatus : selectedOrder.status;
      const { error: rpcErr } = await supabase.rpc("staff_update_order_status", {
        p_order_id: selectedOrder.id,
        p_new_status: targetStatus,
        p_comment: comment.trim() || null,
        p_courier_partner: canManageShipment ? courierPartner.trim() || null : null,
        p_tracking_number: canManageShipment ? trackingNumber.trim() || null : null,
        p_tracking_url: canManageShipment ? trackingUrl.trim() || null : null,
      });

      if (rpcErr) {
        // Fallback if Phase 3 RPC is not yet deployed
        const updates = {};
        if (canUpdateStatus) updates.status = targetStatus;
        if (canManageShipment) {
          updates.courier_partner = courierPartner.trim() || null;
          updates.tracking_number = trackingNumber.trim() || null;
          updates.tracking_url = trackingUrl.trim() || null;
        }
        const { error: upErr } = await supabase
          .from("orders")
          .update(updates)
          .eq("id", selectedOrder.id);
        if (upErr) throw upErr;

        if (canUpdateStatus && targetStatus !== selectedOrder.status) {
          await supabase.from("order_status_history").insert({
            order_id: selectedOrder.id,
            old_status: selectedOrder.status,
            new_status: targetStatus,
            comment: comment.trim() || null,
            changed_by: user?.id ?? null,
          });
        }

        await logActivity({
          actorId: user?.id,
          actorEmail: user?.email,
          actorRole: role,
          action: "staff_update_order",
          entityType: "order",
          entityId: selectedOrder.id,
          details: {
            order_number: selectedOrder.order_number,
            old_status: selectedOrder.status,
            new_status: targetStatus,
          },
        });
      }

      setSelectedOrder(null);
      loadOrders();
    } catch (err) {
      alert(err.message || "Failed to update order.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        o.order_number?.toLowerCase().includes(q) ||
        o.customers?.full_name?.toLowerCase().includes(q) ||
        o.tracking_number?.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  return (
    <div>
      <PageHeader
        title="Orders & Shipment Fulfillment"
        description="Process orders through packing, courier dispatch, and delivery tracking."
      />

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, customer, or tracking ID..."
              className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated pl-10 pr-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            {STAFF_ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {loading ? (
        <p className="text-sm text-text-muted">Loading orders...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="No matching orders"
          description="Try adjusting your status filter or search query."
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
                  <th className="pb-3 pr-4">Shipment</th>
                  <th className="pb-3 pr-4">Total</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4">
                      <p className="font-mono font-semibold text-text-primary">{o.order_number}</p>
                      <p className="text-xs text-text-muted">{formatDate(o.created_at)}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-text-primary">{o.customers?.full_name || "Guest"}</p>
                      <p className="text-xs text-text-muted">
                        {canViewSensitive ? o.customers?.phone || o.customers?.email : maskPhone(o.customers?.phone)}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={STATUS_TONE[o.status] || "neutral"}>
                        {o.status.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-text-secondary">
                      {o.courier_partner ? (
                        <div>
                          <p className="font-semibold text-text-primary">{o.courier_partner}</p>
                          <p className="font-mono text-text-muted">{o.tracking_number || "Pending ID"}</p>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 pr-4 font-semibold">{formatINR(o.total_amount)}</td>
                    <td className="py-3 text-right">
                      <Button
                        variant="secondary"
                        className="px-3.5 text-xs"
                        onClick={() => openOrderModal(o)}
                      >
                        <Truck className="h-3.5 w-3.5" />
                        {canUpdateStatus || canManageShipment ? "Process" : "View"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Order Fulfillment & Packing Slip Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.order_number}` : ""}
        maxWidth="max-w-3xl"
      >
        {selectedOrder && (
          <div className="space-y-5">
            {/* Packing Summary */}
            <div className="rounded-xl border border-border bg-bg-elevated p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-info">
                  Packing &amp; Shipping Summary
                </h3>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-text-secondary hover:text-text-primary"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Slip
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-text-muted">Recipient</p>
                  <p className="font-semibold text-text-primary">
                    {selectedOrder.shipping_address_snapshot?.full_name ||
                      selectedOrder.customers?.full_name ||
                      "Customer"}
                  </p>
                  <p className="text-text-secondary">
                    {canViewSensitive
                      ? selectedOrder.shipping_address_snapshot?.phone || selectedOrder.customers?.phone
                      : maskPhone(selectedOrder.shipping_address_snapshot?.phone || selectedOrder.customers?.phone)}
                    {" · "}
                    {canViewSensitive
                      ? selectedOrder.customers?.email
                      : maskEmail(selectedOrder.customers?.email)}
                  </p>
                </div>
                <div>
                  <p className="text-text-muted">Delivery Destination</p>
                  <p className="text-text-secondary">
                    {selectedOrder.shipping_address_snapshot?.city || "—"},{" "}
                    {selectedOrder.shipping_address_snapshot?.state || "—"}{" "}
                    {selectedOrder.shipping_address_snapshot?.pincode || ""}
                  </p>
                  {canViewSensitive && selectedOrder.shipping_address_snapshot?.address_line1 && (
                    <p className="text-text-muted">
                      {selectedOrder.shipping_address_snapshot.address_line1}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 border-t border-border pt-3">
                <p className="mb-2 text-xs font-semibold text-text-muted">Items to Pack</p>
                <ul className="space-y-1.5 text-xs">
                  {(selectedOrder.order_items || []).map((item) => (
                    <li key={item.id} className="flex items-center justify-between">
                      <span className="text-text-primary">
                        {item.quantity}× {item.product_name_snapshot}{" "}
                        {item.variant_name_snapshot ? `(${item.variant_name_snapshot})` : ""}{" "}
                        <span className="font-mono text-text-muted">[{item.sku_snapshot}]</span>
                      </span>
                      <span className="font-semibold text-text-secondary">{formatINR(item.line_total)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {(canUpdateStatus || canManageShipment) && (
              <form onSubmit={handleSaveOrder} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {canUpdateStatus && (
                    <Select
                      id="so-status"
                      label="Fulfillment Status"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                    >
                      {STAFF_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, " ")}
                        </option>
                      ))}
                    </Select>
                  )}
                  {canManageShipment && (
                    <Input
                      id="so-courier"
                      label="Courier Partner"
                      value={courierPartner}
                      onChange={(e) => setCourierPartner(e.target.value)}
                      placeholder="Delhivery / BlueDart"
                    />
                  )}
                </div>

                {canManageShipment && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      id="so-track-id"
                      label="Tracking Number / AWB"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="AWB123456789"
                    />
                    <Input
                      id="so-track-url"
                      label="Tracking URL (optional)"
                      type="url"
                      value={trackingUrl}
                      onChange={(e) => setTrackingUrl(e.target.value)}
                      placeholder="https://tracking.example.com/..."
                    />
                  </div>
                )}

                <Input
                  id="so-comment"
                  label="Status Note (recorded in order history)"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Packed and handed over to courier"
                />

                <div className="flex justify-end gap-3 pt-2">
                  <Button variant="secondary" onClick={() => setSelectedOrder(null)}>
                    Close
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Order Update"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
