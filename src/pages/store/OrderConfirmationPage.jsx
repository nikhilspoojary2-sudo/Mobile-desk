import { useState } from "react";
import { useLocation, useParams, Link } from "react-router-dom";
import { CheckCircle2, ArrowRight, FileText } from "lucide-react";
import { formatINR } from "../../lib/format";
import GstInvoiceModal from "../../components/store/GstInvoiceModal";

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const { state } = useLocation();
  const summary = state?.orderSummary;
  const invoice = state?.invoice || null;
  const email = state?.email || "";
  const paymentVerified = Boolean(state?.paymentVerified || summary?.payment_status === "successful");
  const isCod = state?.paymentMethod === "cod";
  const [invoiceOpen, setInvoiceOpen] = useState(false);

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
            {Number(summary.discount_amount) > 0 && (
              <div className="flex justify-between text-success">
                <span>Discount</span>
                <span>-{formatINR(summary.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-text-secondary">
              <span>Shipping</span>
              <span>{formatINR(summary.shipping_charge)}</span>
            </div>
            {Number(summary.cgst_amount) > 0 && (
              <div className="flex justify-between text-xs text-text-muted">
                <span>CGST + SGST (Intra-state)</span>
                <span>
                  {formatINR(summary.cgst_amount)} + {formatINR(summary.sgst_amount)}
                </span>
              </div>
            )}
            {Number(summary.igst_amount) > 0 && (
              <div className="flex justify-between text-xs text-text-muted">
                <span>IGST (Inter-state)</span>
                <span>{formatINR(summary.igst_amount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2 font-bold text-text-primary">
              <span>{paymentVerified ? "Total Paid" : "Total Payable"}</span>
              <span>{formatINR(summary.total_amount)}</span>
            </div>
            <p className="pt-1 text-xs text-text-muted">
              Payment Status:{" "}
              <strong className={paymentVerified ? "text-success" : "text-warning"}>
                {paymentVerified
                  ? "PAID (Verified via Razorpay)"
                  : isCod
                  ? "Cash on Delivery (Pay on Delivery)"
                  : "Pending Verification"}
              </strong>
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {invoice && (
            <button
              type="button"
              onClick={() => setInvoiceOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-accent/40 bg-accent-soft/40 px-6 text-sm font-semibold text-info hover:bg-accent-soft"
            >
              <FileText className="h-4 w-4" /> View GST Invoice
            </button>
          )}
          <Link
            to={`/track?order=${encodeURIComponent(orderNumber)}${email ? `&email=${encodeURIComponent(email)}` : ""}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Track Order <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/shop"
            className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-bg-elevated px-6 text-sm font-semibold text-text-primary hover:border-border-strong"
          >
            Continue Shopping
          </Link>
        </div>
      </div>

      <GstInvoiceModal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        invoice={invoice}
        orderNumber={orderNumber}
      />
    </div>
  );
}
