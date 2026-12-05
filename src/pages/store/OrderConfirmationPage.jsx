import { useLocation, useParams, Link } from "react-router-dom";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { formatINR } from "../../lib/format";

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const { state } = useLocation();
  const summary = state?.orderSummary;
  const email = state?.email || "";

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <div className="rounded-2xl border border-border bg-surface p-8">
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
        <h1 className="mt-4 font-display text-3xl font-bold text-text-primary">Order Confirmed</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Thank you for shopping with Mobiledesk! Your order number is{" "}
          <strong className="font-mono text-info">{orderNumber}</strong>.
        </p>

        {summary && (
          <div className="mt-6 space-y-2 rounded-xl border border-border bg-bg-elevated p-4 text-left text-sm">
            <div className="flex justify-between text-text-secondary">
              <span>Subtotal</span>
              <span>{formatINR(summary.subtotal)}</span>
            </div>
            <div className="flex justify-between text-text-secondary">
              <span>Discount</span>
              <span>-{formatINR(summary.discount_amount)}</span>
            </div>
            <div className="flex justify-between text-text-secondary">
              <span>Shipping</span>
              <span>{formatINR(summary.shipping_charge)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 font-bold text-text-primary">
              <span>Total Payable</span>
              <span>{formatINR(summary.total_amount)}</span>
            </div>
            <p className="pt-1 text-xs text-text-muted">
              Payment Status: Pending (Razorpay gateway integration scheduled for Phase 3).
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to={`/track?order=${encodeURIComponent(orderNumber)}${email ? `&email=${encodeURIComponent(email)}` : ""}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Track Order <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/shop"
            className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-bg-elevated px-6 text-sm font-semibold text-text-primary"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
