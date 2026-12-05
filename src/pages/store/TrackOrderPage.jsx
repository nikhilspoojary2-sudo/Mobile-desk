import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, CheckCircle2, Circle } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatINR, formatDate } from "../../lib/format";

const TIMELINE_STEPS = [
  "order_placed",
  "payment_confirmed",
  "processing",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
];

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get("order") || "");
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const performLookup = async (ordNum, mail) => {
    if (!ordNum.trim() || !mail.trim()) return;
    setLoading(true);
    setError("");
    try {
      const { data, error: rpcErr } = await supabase.rpc("track_order_by_number", {
        p_order_number: ordNum.trim(),
        p_email: mail.trim().toLowerCase(),
      });
      if (rpcErr) throw rpcErr;
      if (!data) {
        setError("No order found matching that Order Number and Email.");
        setResult(null);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err.message || "Unable to look up order.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const o = searchParams.get("order");
    const e = searchParams.get("email");
    if (o && e) performLookup(o, e);
  }, []);

  const currentIndex = result ? TIMELINE_STEPS.indexOf(result.status) : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="font-display text-3xl font-bold text-text-primary">Live Order Tracking</h1>
      <p className="mt-1 text-sm text-text-secondary">
        Enter your Mobiledesk Order Number and email address to view real-time status.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          performLookup(orderNumber, email);
        }}
        className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-12"
      >
        <input
          required
          placeholder="Order # (e.g. MD-2026-1001)"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary sm:col-span-5"
        />
        <input
          required
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-[44px] rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary sm:col-span-5"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover sm:col-span-2"
        >
          <Search className="h-4 w-4" /> Track
        </button>
      </form>

      {error && (
        <div className="mt-5 rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8 space-y-6 rounded-2xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="font-mono text-lg font-bold text-info">{result.order_number}</p>
              <p className="text-xs text-text-muted">Placed on {formatDate(result.created_at)}</p>
            </div>
            <div className="text-right">
              <p className="text-base font-bold text-text-primary">{formatINR(result.total_amount)}</p>
              <p className="text-xs capitalize text-success">{result.status.replace(/_/g, " ")}</p>
            </div>
          </div>

          {result.courier_partner && (
            <div className="rounded-xl border border-border bg-bg-elevated p-3 text-xs text-text-secondary">
              Courier: <strong className="text-text-primary">{result.courier_partner}</strong>
              {result.tracking_number ? ` · Tracking ID: ${result.tracking_number}` : ""}
            </div>
          )}

          {/* Visual Timeline */}
          <div className="space-y-3">
            {TIMELINE_STEPS.map((step, idx) => {
              const done = currentIndex >= idx;
              return (
                <div key={step} className="flex items-center gap-3">
                  {done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-text-muted" />
                  )}
                  <span
                    className={`text-sm capitalize ${
                      done ? "font-semibold text-text-primary" : "text-text-muted"
                    }`}
                  >
                    {step.replace(/_/g, " ")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
