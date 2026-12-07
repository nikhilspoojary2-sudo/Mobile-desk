import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { PageHeader, Card, Button, Input, Textarea, Select } from "../components/ui/UiPrimitives";

export default function SettingsPage() {
  const { user, role } = useAuth();
  const [gst, setGst] = useState(null);
  const [shipping, setShipping] = useState(null);
  const [website, setWebsite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [{ data: g }, { data: s }, { data: w }] = await Promise.all([
        supabase.from("gst_settings").select("*").limit(1).maybeSingle(),
        supabase.from("shipping_settings").select("*").limit(1).maybeSingle(),
        supabase.from("website_settings").select("*").limit(1).maybeSingle(),
      ]);
      setGst(g);
      setShipping(s);
      setWebsite(w);
      setLoading(false);
    }
    load();
  }, []);

  const saveGst = async (e) => {
    e.preventDefault();
    setSaving("gst");
    try {
      const { error } = await supabase.from("gst_settings").update(gst).eq("id", gst.id);
      if (error) throw error;
      await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "update_gst_settings", entityType: "gst_settings", entityId: gst.id });
      alert("GST settings saved.");
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving("");
    }
  };

  const saveShipping = async (e) => {
    e.preventDefault();
    setSaving("shipping");
    try {
      const { error } = await supabase.from("shipping_settings").update(shipping).eq("id", shipping.id);
      if (error) throw error;
      await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "update_shipping_settings", entityType: "shipping_settings", entityId: shipping.id });
      alert("Shipping settings saved.");
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving("");
    }
  };

  const saveWebsite = async (e) => {
    e.preventDefault();
    setSaving("website");
    try {
      const { error } = await supabase.from("website_settings").update(website).eq("id", website.id);
      if (error) throw error;
      await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "update_website_settings", entityType: "website_settings", entityId: website.id });
      alert("Website settings saved.");
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving("");
    }
  };

  return (
    <div>
      <PageHeader
        title="GST, Shipping & Website Settings"
        description="Configure legal GSTIN details, Pan-India shipping thresholds, and store identity."
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading settings...</p>
      ) : (
        <div className="space-y-6">
          {gst && (
            <Card>
              <h2 className="mb-4 font-display text-lg font-bold">GST &amp; Tax Configuration</h2>
              <form onSubmit={saveGst} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input id="gst-legal" label="Legal Business Name" value={gst.legal_name} onChange={(e) => setGst({ ...gst, legal_name: e.target.value })} />
                <Input id="gst-trade" label="Trade Name" value={gst.trade_name} onChange={(e) => setGst({ ...gst, trade_name: e.target.value })} />
                <Input id="gst-num" label="GSTIN" value={gst.gstin} onChange={(e) => setGst({ ...gst, gstin: e.target.value })} />
                <Input id="gst-state" label="State Name" value={gst.state_name} onChange={(e) => setGst({ ...gst, state_name: e.target.value })} />
                <Input id="gst-code" label="State Code" value={gst.state_code} onChange={(e) => setGst({ ...gst, state_code: e.target.value })} />
                <Input id="gst-rate" label="Default GST Rate (%)" type="number" step="0.01" value={gst.default_gst_rate} onChange={(e) => setGst({ ...gst, default_gst_rate: Number(e.target.value) })} />
                <Input id="gst-inv-prefix" label="Invoice Prefix" value={gst.invoice_prefix ?? "MD-INV-"} onChange={(e) => setGst({ ...gst, invoice_prefix: e.target.value })} />
                <Input id="gst-inv-seq" label="Next Invoice Sequence #" type="number" min="1" value={gst.next_invoice_number ?? 1001} onChange={(e) => setGst({ ...gst, next_invoice_number: Number(e.target.value) })} />
                <Textarea id="gst-addr" label="Registered Address" rows={2} className="sm:col-span-2" value={gst.registered_address} onChange={(e) => setGst({ ...gst, registered_address: e.target.value })} />
                <Textarea id="gst-footer" label="Invoice Footer Notes" rows={2} className="sm:col-span-2" value={gst.invoice_footer_notes ?? ""} onChange={(e) => setGst({ ...gst, invoice_footer_notes: e.target.value })} />
                <div className="sm:col-span-2 flex justify-end">
                  <Button type="submit" disabled={saving === "gst"}>{saving === "gst" ? "Saving..." : "Save GST Settings"}</Button>
                </div>
              </form>
            </Card>
          )}

          {shipping && (
            <Card>
              <h2 className="mb-4 font-display text-lg font-bold">Shipping &amp; Courier Configuration</h2>
              <form onSubmit={saveShipping} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input id="sh-thresh" label="Free Shipping Threshold (₹)" type="number" step="0.01" value={shipping.free_shipping_threshold} onChange={(e) => setShipping({ ...shipping, free_shipping_threshold: Number(e.target.value) })} />
                <Input id="sh-std" label="Standard Shipping Rate (₹)" type="number" step="0.01" value={shipping.standard_rate} onChange={(e) => setShipping({ ...shipping, standard_rate: Number(e.target.value) })} />
                <Input id="sh-exp" label="Express Shipping Rate (₹)" type="number" step="0.01" value={shipping.express_rate} onChange={(e) => setShipping({ ...shipping, express_rate: Number(e.target.value) })} />
                <Input id="sh-partner" label="Courier Partner" value={shipping.courier_partner} onChange={(e) => setShipping({ ...shipping, courier_partner: e.target.value })} />
                <Input id="sh-days" label="Estimated Delivery Window" value={shipping.estimated_delivery_days} onChange={(e) => setShipping({ ...shipping, estimated_delivery_days: e.target.value })} />
                <Input id="sh-gst" label="Shipping GST Rate (%)" type="number" step="0.01" value={shipping.shipping_gst_rate ?? 18} onChange={(e) => setShipping({ ...shipping, shipping_gst_rate: Number(e.target.value) })} />
                <div className="sm:col-span-2 flex justify-end">
                  <Button type="submit" disabled={saving === "shipping"}>{saving === "shipping" ? "Saving..." : "Save Shipping Settings"}</Button>
                </div>
              </form>
            </Card>
          )}

          {website && (
            <Card>
              <h2 className="mb-4 font-display text-lg font-bold">Website &amp; Policy Settings</h2>
              <form onSubmit={saveWebsite} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input id="wb-name" label="Store Name" value={website.store_name} onChange={(e) => setWebsite({ ...website, store_name: e.target.value })} />
                <Input id="wb-tag" label="Tagline" value={website.tagline} onChange={(e) => setWebsite({ ...website, tagline: e.target.value })} />
                <Input id="wb-email" label="Support Email" value={website.support_email} onChange={(e) => setWebsite({ ...website, support_email: e.target.value })} />
                <Input id="wb-wa" label="WhatsApp Number" value={website.whatsapp_number} onChange={(e) => setWebsite({ ...website, whatsapp_number: e.target.value })} />
                <Input id="wb-ret" label="Return Window (Days)" type="number" value={website.return_window_days} onChange={(e) => setWebsite({ ...website, return_window_days: Number(e.target.value) })} />
                <Input id="wb-rp-key" label="Razorpay Public Key ID (rzp_test_... / rzp_live_...)" value={website.razorpay_key_id ?? ""} onChange={(e) => setWebsite({ ...website, razorpay_key_id: e.target.value })} placeholder="rzp_test_xxxxxxxxxxxxxx" />
                <Select id="wb-rp-mode" label="Razorpay Mode" value={website.razorpay_mode ?? "test"} onChange={(e) => setWebsite({ ...website, razorpay_mode: e.target.value })}>
                  <option value="test">Test Mode</option>
                  <option value="live">Live Production Mode</option>
                </Select>
                <Input id="wb-sender" label="Order Notification Sender Email" value={website.sender_email ?? ""} onChange={(e) => setWebsite({ ...website, sender_email: e.target.value })} placeholder="orders@yourdomain.com" />
                <div className="flex flex-wrap items-center gap-6 sm:col-span-2 rounded-xl border border-border bg-bg-elevated p-3.5 text-xs">
                  <label className="flex items-center gap-2 font-semibold text-text-primary">
                    <input type="checkbox" checked={Boolean(website.cod_enabled)} onChange={(e) => setWebsite({ ...website, cod_enabled: e.target.checked })} />
                    Enable Cash on Delivery (COD)
                  </label>
                  <label className="flex items-center gap-2 font-semibold text-text-primary">
                    <input type="checkbox" checked={Boolean(website.smtp_enabled)} onChange={(e) => setWebsite({ ...website, smtp_enabled: e.target.checked })} />
                    Enable Email Confirmations (requires RESEND_API_KEY in Edge Secrets)
                  </label>
                </div>
                <Textarea id="wb-pol" label="Return Policy Summary" rows={2} className="sm:col-span-2" value={website.return_policy_summary} onChange={(e) => setWebsite({ ...website, return_policy_summary: e.target.value })} />
                <p className="sm:col-span-2 text-xs text-text-muted">
                  Security note: <code>RAZORPAY_KEY_SECRET</code>, <code>RAZORPAY_WEBHOOK_SECRET</code>, and <code>RESEND_API_KEY</code> must be configured in Supabase Edge Function Secrets — never in frontend settings.
                </p>
                <div className="sm:col-span-2 flex justify-end">
                  <Button type="submit" disabled={saving === "website"}>{saving === "website" ? "Saving..." : "Save Website Settings"}</Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
