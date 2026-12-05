import { useEffect, useState } from "react";
import { Plus, Trash2, TicketPercent } from "lucide-react";
import { supabase } from "../lib/supabase";
import { formatINR, formatDate } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { PageHeader, Card, Button, Input, Select, Badge, Modal, EmptyState } from "../components/ui/UiPrimitives";

const EMPTY_COUPON = {
  code: "",
  description: "",
  discount_type: "percentage",
  discount_value: 10,
  min_order_value: 0,
  max_discount_amount: "",
  usage_limit: "",
  valid_from: "",
  valid_until: "",
  is_active: true,
};

export default function CouponsPage() {
  const { user, role } = useAuth();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);

  const loadCoupons = async () => {
    setLoading(true);
    const { data } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
    setCoupons(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const createCoupon = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || null,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        min_order_value: Number(form.min_order_value) || 0,
        max_discount_amount: form.max_discount_amount ? Number(form.max_discount_amount) : null,
        usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
        valid_from: form.valid_from ? new Date(form.valid_from).toISOString() : null,
        valid_until: form.valid_until ? new Date(form.valid_until).toISOString() : null,
        is_active: form.is_active,
      };
      const { data, error } = await supabase.from("coupons").insert(payload).select().single();
      if (error) throw error;
      await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "create", entityType: "coupon", entityId: data.id, details: { code: payload.code } });
      setModalOpen(false);
      loadCoupons();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    const { error } = await supabase.from("coupons").update({ is_active: !c.is_active }).eq("id", c.id);
    if (error) return alert(error.message);
    loadCoupons();
  };

  const deleteCoupon = async (c) => {
    if (!confirm(`Delete coupon "${c.code}"?`)) return;
    const { error } = await supabase.from("coupons").delete().eq("id", c.id);
    if (error) return alert(error.message);
    loadCoupons();
  };

  return (
    <div>
      <PageHeader
        title="Coupons & Promotions"
        description="Manage discount codes, minimum purchase rules, validity windows, and usage limits."
        actions={
          <Button
            onClick={() => {
              setForm(EMPTY_COUPON);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Create Coupon
          </Button>
        }
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading coupons...</p>
      ) : coupons.length === 0 ? (
        <EmptyState
          icon={TicketPercent}
          title="No coupons created yet"
          description="Create percentage or fixed-amount promo codes for Mobiledesk campaigns."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-muted">
                <tr>
                  <th className="pb-3 pr-4">Code</th>
                  <th className="pb-3 pr-4">Discount</th>
                  <th className="pb-3 pr-4">Min Order</th>
                  <th className="pb-3 pr-4">Usage</th>
                  <th className="pb-3 pr-4">Validity</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-mono font-bold text-info">{c.code}</td>
                    <td className="py-3 pr-4 font-semibold text-text-primary">
                      {c.discount_type === "percentage" ? `${c.discount_value}%` : formatINR(c.discount_value)}
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">{formatINR(c.min_order_value)}</td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {c.used_count} / {c.usage_limit ?? "∞"}
                    </td>
                    <td className="py-3 pr-4 text-xs text-text-muted">
                      {c.valid_until ? formatDate(c.valid_until) : "No expiry"}
                    </td>
                    <td className="py-3 pr-4">
                      <button type="button" onClick={() => toggleActive(c)}>
                        <Badge tone={c.is_active ? "success" : "neutral"}>
                          {c.is_active ? "Active" : "Paused"}
                        </Badge>
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        aria-label={`Delete ${c.code}`}
                        onClick={() => deleteCoupon(c)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-danger hover:bg-danger/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Promotional Coupon">
        <form onSubmit={createCoupon} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="cp-code"
            label="Coupon Code"
            required
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="TECH10"
          />
          <Select
            id="cp-type"
            label="Discount Type"
            value={form.discount_type}
            onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </Select>
          <Input
            id="cp-val"
            label="Discount Value"
            type="number"
            step="0.01"
            required
            value={form.discount_value}
            onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
          />
          <Input
            id="cp-min"
            label="Minimum Order Value (₹)"
            type="number"
            step="0.01"
            value={form.min_order_value}
            onChange={(e) => setForm({ ...form, min_order_value: e.target.value })}
          />
          <Input
            id="cp-limit"
            label="Usage Limit (blank = unlimited)"
            type="number"
            value={form.usage_limit}
            onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
          />
          <Input
            id="cp-until"
            label="Valid Until"
            type="datetime-local"
            value={form.valid_until}
            onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
          />
          <Input
            id="cp-desc"
            label="Description"
            className="sm:col-span-2"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Create Coupon"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
