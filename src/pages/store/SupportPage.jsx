import { useState } from "react";
import { Mail, MessageCircle, Send } from "lucide-react";
import { useStore } from "../../context/StoreContext";

export default function SupportPage() {
  const { websiteSettings } = useStore();
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-info">Customer Care</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-text-primary">Support &amp; Help</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Questions about products, orders, GST invoices, or our {websiteSettings?.return_window_days || 7}-day return policy? Reach out anytime.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <MessageCircle className="h-6 w-6 text-success" />
            <h2 className="mt-3 font-display text-base font-bold text-text-primary">WhatsApp Support</h2>
            <p className="mt-1 text-sm text-text-secondary">
              {websiteSettings?.whatsapp_number || "+91-9000000000"}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <Mail className="h-6 w-6 text-accent" />
            <h2 className="mt-3 font-display text-base font-bold text-text-primary">Email Support</h2>
            <p className="mt-1 text-sm text-text-secondary">
              {websiteSettings?.support_email || "support@mobiledesk.example"}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 md:col-span-7">
          {submitted ? (
            <div className="py-8 text-center">
              <p className="font-display text-lg font-bold text-success">Enquiry Received</p>
              <p className="mt-2 text-sm text-text-secondary">
                Our support team will respond to your email shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
              }}
              className="space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-text-primary">Send a Message</h2>
              <input required placeholder="Your Name" className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <input required type="email" placeholder="Email Address" className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <input placeholder="Order Number (optional)" className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <textarea required rows={4} placeholder="How can we help?" className="w-full rounded-xl border border-border bg-bg-elevated p-3.5 text-sm text-text-primary" />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <Send className="h-4 w-4" /> Submit Enquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
