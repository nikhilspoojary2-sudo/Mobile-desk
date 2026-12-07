import { useEffect, useState } from "react";
import { CreditCard, RotateCcw, Webhook } from "lucide-react";
import { supabase, extractFunctionError } from "../lib/supabase";
import { formatDate, formatINR } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Input,
  Modal,
  EmptyState,
} from "../components/ui/UiPrimitives";

const PAYMENT_TONE = {
  captured: "success",
  authorized: "info",
  created: "warning",
  failed: "danger",
  cancelled: "neutral",
  refunded: "neutral",
  partially_refunded: "warning",
};

export default function PaymentsPage() {
  const { user, role } = useAuth();
  const [tab, setTab] = useState("payments");
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [refundTarget, setRefundTarget] = useState(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [processingRefund, setProcessingRefund] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [{ data: p }, { data: r }, { data: w }] = await Promise.all([
      supabase
        .from("payments")
        .select("*, orders(id, order_number, status), customers(full_name, email)")
        .order("created_at", { ascending: false })
        .limit(80),
      supabase
        .from("refunds")
        .select("*, orders(order_number)")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("webhook_event_logs")
        .select("*")
        .order("received_at", { ascending: false })
        .limit(50),
    ]);
    setPayments(p ?? []);
    setRefunds(r ?? []);
    setWebhooks(w ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const submitRefund = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    setProcessingRefund(true);
    try {
      const { data, error } = await supabase.functions.invoke("process-razorpay-refund", {
        body: {
          payment_id: refundTarget.id,
          amount: Number(refundAmount),
          reason: refundReason.trim() || "Admin initiated refund",
        },
      });
      if (error || data?.error) {
        throw new Error(await extractFunctionError(error, data, "Failed to process refund."));
      }

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: "issue_razorpay_refund",
        entityType: "payment",
        entityId: refundTarget.id,
        details: { amount: Number(refundAmount), order_number: refundTarget.orders?.order_number },
      });

      setRefundTarget(null);
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessingRefund(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Payments, Refunds & Webhooks"
        description="Monitor Razorpay transactions, issue refunds, and inspect webhook delivery logs."
      />

      <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setTab("payments")}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold ${
            tab === "payments" ? "bg-accent text-white" : "border border-border bg-surface text-text-secondary"
          }`}
        >
          <CreditCard className="h-4 w-4" /> Transactions ({payments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("refunds")}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold ${
            tab === "refunds" ? "bg-accent text-white" : "border border-border bg-surface text-text-secondary"
          }`}
        >
          <RotateCcw className="h-4 w-4" /> Refunds ({refunds.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("webhooks")}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold ${
            tab === "webhooks" ? "bg-accent text-white" : "border border-border bg-surface text-text-secondary"
          }`}
        >
          <Webhook className="h-4 w-4" /> Webhook Logs ({webhooks.length})
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-text-muted">Loading payment records...</p>
      ) : tab === "payments" ? (
        payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payment transactions yet"
            description="Razorpay payment attempts and captured transactions will appear here."
          />
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-text-muted">
                  <tr>
                    <th className="pb-3 pr-4">Order</th>
                    <th className="pb-3 pr-4">Customer</th>
                    <th className="pb-3 pr-4">Razorpay IDs</th>
                    <th className="pb-3 pr-4">Method</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4">
                        <p className="font-mono font-semibold text-text-primary">
                          {p.orders?.order_number || "—"}
                        </p>
                        <p className="text-xs text-text-muted">{formatDate(p.created_at)}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="text-text-primary">{p.customers?.full_name || "Guest"}</p>
                        <p className="text-xs text-text-muted">{p.customers?.email}</p>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        <p className="text-text-secondary">{p.razorpay_order_id || "—"}</p>
                        <p className="text-info">{p.razorpay_payment_id || "—"}</p>
                      </td>
                      <td className="py-3 pr-4 capitalize text-text-secondary">{p.method || "—"}</td>
                      <td className="py-3 pr-4 font-semibold">{formatINR(p.amount)}</td>
                      <td className="py-3 pr-4">
                        <Badge tone={PAYMENT_TONE[p.status] || "neutral"}>{p.status}</Badge>
                      </td>
                      <td className="py-3 text-right">
                        {p.status === "captured" && p.razorpay_payment_id && (
                          <Button
                            variant="secondary"
                            className="px-3 text-xs"
                            onClick={() => {
                              setRefundTarget(p);
                              setRefundAmount(String(p.amount));
                              setRefundReason("");
                            }}
                          >
                            Refund
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === "refunds" ? (
        <Card>
          {refunds.length === 0 ? (
            <p className="text-sm text-text-muted">No refunds issued yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-text-muted">
                  <tr>
                    <th className="pb-3 pr-4">Order</th>
                    <th className="pb-3 pr-4">Refund ID</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Reason</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {refunds.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 font-mono font-semibold">{r.orders?.order_number}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-info">{r.razorpay_refund_id}</td>
                      <td className="py-3 pr-4 font-semibold">{formatINR(r.amount)}</td>
                      <td className="py-3 pr-4 text-text-secondary">{r.reason || "—"}</td>
                      <td className="py-3 text-right">
                        <Badge tone={r.status === "processed" ? "success" : "warning"}>{r.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <Card>
          {webhooks.length === 0 ? (
            <p className="text-sm text-text-muted">No webhook events logged yet.</p>
          ) : (
            <ul className="divide-y divide-border/60 text-xs">
              {webhooks.map((w) => (
                <li key={w.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-mono font-semibold text-info">{w.event_type}</p>
                    <p className="text-text-muted">Event ID: {w.event_id}</p>
                    {w.error_message && <p className="text-danger">{w.error_message}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={w.processed ? "success" : "warning"}>
                      {w.processed ? "Processed" : "Pending"}
                    </Badge>
                    <span className="text-text-muted">{formatDate(w.received_at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={`Issue Refund — ${refundTarget?.orders?.order_number || ""}`}
      >
        <form onSubmit={submitRefund} className="space-y-4">
          <Input
            id="ref-amt"
            label={`Refund Amount (Max: ${formatINR(refundTarget?.amount)})`}
            type="number"
            step="0.01"
            min="1"
            max={refundTarget?.amount}
            required
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
          />
          <Input
            id="ref-reason"
            label="Reason"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Customer requested cancellation / return"
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setRefundTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={processingRefund}>
              {processingRefund ? "Processing..." : "Confirm Refund"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
