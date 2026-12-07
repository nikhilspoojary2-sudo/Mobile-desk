import { Printer, X } from "lucide-react";
import { formatDate, formatINR } from "../../lib/format";

export default function GstInvoiceModal({ open, onClose, invoice, orderNumber }) {
  if (!open || !invoice) return null;

  const seller = invoice.seller_snapshot || {};
  const buyer = invoice.buyer_snapshot || {};
  const tax = invoice.tax_breakdown || {};
  const items = Array.isArray(tax.items) ? tax.items : [];
  const addr = buyer.address || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-text-primary shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-border pb-4 print:hidden">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-info">Tax Invoice</p>
            <h2 className="font-display text-xl font-bold">{invoice.invoice_number}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <Printer className="h-4 w-4" /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-text-secondary hover:text-text-primary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-6 text-sm">
          <div className="grid grid-cols-1 gap-6 border-b border-border pb-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-text-muted">Sold By</p>
              <p className="mt-1 font-display text-base font-bold text-text-primary">
                {seller.legal_name || seller.trade_name || "Mobiledesk"}
              </p>
              <p className="text-xs text-text-secondary">{seller.registered_address}</p>
              <p className="mt-1 font-mono text-xs text-info">GSTIN: {seller.gstin || "—"}</p>
              <p className="text-xs text-text-muted">
                State: {seller.state_name} ({seller.state_code})
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-text-muted">Invoice Details</p>
              <p className="mt-1 font-mono font-bold text-text-primary">{invoice.invoice_number}</p>
              {orderNumber && (
                <p className="text-xs text-text-secondary">
                  Order #: <span className="font-mono">{orderNumber}</span>
                </p>
              )}
              <p className="text-xs text-text-muted">Issued: {formatDate(invoice.issued_at)}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-bg-elevated p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-text-muted">Billed &amp; Shipped To</p>
            <p className="mt-1 font-semibold text-text-primary">{buyer.full_name || "Customer"}</p>
            <p className="text-xs text-text-secondary">
              {buyer.email} {buyer.phone ? `· ${buyer.phone}` : ""}
            </p>
            {addr.line1 && (
              <p className="mt-1 text-xs text-text-secondary">
                {addr.line1}
                {addr.line2 ? `, ${addr.line2}` : ""}, {addr.city}, {addr.state} — {addr.pincode}
              </p>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-muted">
                <tr>
                  <th className="pb-2 pr-3">Item</th>
                  <th className="pb-2 pr-3">HSN</th>
                  <th className="pb-2 pr-3 text-right">Qty</th>
                  <th className="pb-2 pr-3 text-right">Unit Price</th>
                  <th className="pb-2 pr-3 text-right">GST %</th>
                  <th className="pb-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {items.map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-text-primary">{item.product_name_snapshot}</p>
                      {item.variant_name_snapshot && (
                        <p className="text-xs text-text-muted">{item.variant_name_snapshot}</p>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-text-secondary">
                      {item.hsn_code_snapshot || "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-right">{item.quantity}</td>
                    <td className="py-2.5 pr-3 text-right">{formatINR(item.unit_price)}</td>
                    <td className="py-2.5 pr-3 text-right">{item.gst_rate_snapshot}%</td>
                    <td className="py-2.5 text-right font-semibold">{formatINR(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs space-y-1.5 border-t border-border pt-4 text-xs sm:text-sm">
            <div className="flex justify-between text-text-secondary">
              <span>Subtotal</span>
              <span>{formatINR(invoice.subtotal)}</span>
            </div>
            {Number(tax.discount_amount) > 0 && (
              <div className="flex justify-between text-success">
                <span>Discount</span>
                <span>-{formatINR(tax.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-text-secondary">
              <span>Shipping</span>
              <span>{formatINR(tax.shipping_charge || 0)}</span>
            </div>
            {Number(tax.cgst_amount) > 0 && (
              <div className="flex justify-between text-text-secondary">
                <span>CGST</span>
                <span>{formatINR(tax.cgst_amount)}</span>
              </div>
            )}
            {Number(tax.sgst_amount) > 0 && (
              <div className="flex justify-between text-text-secondary">
                <span>SGST</span>
                <span>{formatINR(tax.sgst_amount)}</span>
              </div>
            )}
            {Number(tax.igst_amount) > 0 && (
              <div className="flex justify-between text-text-secondary">
                <span>IGST</span>
                <span>{formatINR(tax.igst_amount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2 font-display text-base font-bold text-text-primary">
              <span>Grand Total</span>
              <span>{formatINR(invoice.total_amount)}</span>
            </div>
          </div>

          {seller.footer_notes && (
            <p className="border-t border-border pt-4 text-center text-xs text-text-muted">
              {seller.footer_notes}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
