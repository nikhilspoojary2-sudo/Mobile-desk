import { useEffect, useState } from "react";
import { ArrowDownUp, AlertTriangle } from "lucide-react";
import { supabase } from "../lib/supabase";
import { formatDate, formatINR } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { PageHeader, Card, Button, Input, Select, Badge, Modal } from "../components/ui/UiPrimitives";

export default function InventoryPage() {
  const { user, role } = useAuth();
  const [variants, setVariants] = useState([]);
  const [movements, setMovements] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [loading, setLoading] = useState(true);

  const [adjustModal, setAdjustModal] = useState(false);
  const [form, setForm] = useState({
    variant_id: "",
    dealer_id: "",
    movement_type: "purchase",
    quantity: 1,
    unit_cost: "",
    reference_no: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [{ data: v }, { data: m }, { data: d }] = await Promise.all([
      supabase
        .from("product_variants")
        .select("*, products(name)")
        .order("stock_qty", { ascending: true }),
      supabase
        .from("stock_movements")
        .select("*, product_variants(sku, variant_name, products(name)), dealers(company_name)")
        .order("created_at", { ascending: false })
        .limit(40),
      supabase.from("dealers").select("id, company_name").eq("is_active", true).order("company_name"),
    ]);
    setVariants(v ?? []);
    setMovements(m ?? []);
    setDealers(d ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const submitMovement = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const rawQty = Math.abs(Number(form.quantity));
      if (!rawQty) throw new Error("Quantity must be greater than 0.");
      const signedQty =
        form.movement_type === "damaged" || form.movement_type === "order_deduction"
          ? -rawQty
          : form.movement_type === "adjustment"
          ? Number(form.quantity)
          : rawQty;

      const { error } = await supabase.from("stock_movements").insert({
        variant_id: form.variant_id,
        dealer_id: form.dealer_id || null,
        movement_type: form.movement_type,
        quantity_change: signedQty,
        unit_cost: Number(form.unit_cost) || 0,
        reference_no: form.reference_no.trim() || null,
        notes: form.notes.trim() || null,
        created_by: user?.id ?? null,
      });
      if (error) throw error;

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: "stock_movement",
        entityType: "product_variant",
        entityId: form.variant_id,
        details: { movement_type: form.movement_type, quantity_change: signedQty },
      });

      setAdjustModal(false);
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const displayedVariants = onlyLowStock
    ? variants.filter((v) => v.stock_qty <= v.low_stock_threshold)
    : variants;

  return (
    <div>
      <PageHeader
        title="Inventory & Stock Management"
        description="Track variant-level stock, receive supplier shipments, and review stock movement history."
        actions={
          <div className="flex flex-wrap gap-3">
            <Button
              variant={onlyLowStock ? "primary" : "secondary"}
              onClick={() => setOnlyLowStock((v) => !v)}
            >
              <AlertTriangle className="h-4 w-4" />
              {onlyLowStock ? "Showing Low Stock" : "Filter Low Stock"}
            </Button>
            <Button
              onClick={() => {
                setForm({
                  variant_id: variants[0]?.id || "",
                  dealer_id: "",
                  movement_type: "purchase",
                  quantity: 10,
                  unit_cost: "",
                  reference_no: "",
                  notes: "",
                });
                setAdjustModal(true);
              }}
              disabled={variants.length === 0}
            >
              <ArrowDownUp className="h-4 w-4" /> Receive / Adjust Stock
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6">
        <Card>
          <h2 className="mb-4 font-display text-lg font-bold">Variant Stock Levels</h2>
          {loading ? (
            <p className="text-sm text-text-muted">Loading inventory...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-text-muted">
                  <tr>
                    <th className="pb-3 pr-4">Product / Variant</th>
                    <th className="pb-3 pr-4">SKU</th>
                    <th className="pb-3 pr-4">Selling Price</th>
                    <th className="pb-3 pr-4">Stock</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {displayedVariants.map((v) => (
                    <tr key={v.id}>
                      <td className="py-3 pr-4 font-medium text-text-primary">
                        {v.products?.name} — <span className="text-text-secondary">{v.variant_name}</span>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-text-secondary">{v.sku}</td>
                      <td className="py-3 pr-4 text-text-primary">{formatINR(v.selling_price)}</td>
                      <td className="py-3 pr-4 font-semibold text-text-primary">{v.stock_qty}</td>
                      <td className="py-3">
                        {v.stock_qty === 0 ? (
                          <Badge tone="danger">Out of Stock</Badge>
                        ) : v.stock_qty <= v.low_stock_threshold ? (
                          <Badge tone="warning">Low Stock (≤ {v.low_stock_threshold})</Badge>
                        ) : (
                          <Badge tone="success">In Stock</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 font-display text-lg font-bold">Recent Stock Movements</h2>
          {movements.length === 0 ? (
            <p className="text-sm text-text-muted">No stock movements recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-text-muted">
                  <tr>
                    <th className="pb-3 pr-4">Date</th>
                    <th className="pb-3 pr-4">SKU</th>
                    <th className="pb-3 pr-4">Type</th>
                    <th className="pb-3 pr-4">Change</th>
                    <th className="pb-3 pr-4">New Qty</th>
                    <th className="pb-3">Reference / Dealer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-4 text-xs text-text-muted">{formatDate(m.created_at)}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-text-primary">
                        {m.product_variants?.sku}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge tone={m.quantity_change > 0 ? "success" : "warning"}>
                          {m.movement_type.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 font-semibold">
                        {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                      </td>
                      <td className="py-2.5 pr-4 text-text-secondary">{m.new_qty}</td>
                      <td className="py-2.5 text-xs text-text-secondary">
                        {m.reference_no || "—"} {m.dealers?.company_name ? `(${m.dealers.company_name})` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={adjustModal}
        onClose={() => setAdjustModal(false)}
        title="Receive or Adjust Stock"
      >
        <form onSubmit={submitMovement} className="space-y-4">
          <Select
            id="mov-variant"
            label="Product Variant (SKU)"
            required
            value={form.variant_id}
            onChange={(e) => setForm({ ...form, variant_id: e.target.value })}
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.products?.name} — {v.variant_name} ({v.sku}) [Current: {v.stock_qty}]
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              id="mov-type"
              label="Movement Type"
              value={form.movement_type}
              onChange={(e) => setForm({ ...form, movement_type: e.target.value })}
            >
              <option value="purchase">Purchase / Stock Receiving (+)</option>
              <option value="return_restock">Return Restock (+)</option>
              <option value="adjustment">Manual Adjustment (+/-)</option>
              <option value="damaged">Damaged / Write-off (-)</option>
            </Select>

            <Input
              id="mov-qty"
              label="Quantity"
              type="number"
              required
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              id="mov-dealer"
              label="Dealer / Supplier (optional)"
              value={form.dealer_id}
              onChange={(e) => setForm({ ...form, dealer_id: e.target.value })}
            >
              <option value="">None</option>
              {dealers.map((d) => (
                <option key={d.id} value={d.id}>{d.company_name}</option>
              ))}
            </Select>

            <Input
              id="mov-cost"
              label="Unit Purchase Cost (₹)"
              type="number"
              step="0.01"
              value={form.unit_cost}
              onChange={(e) => setForm({ ...form, unit_cost: e.target.value })}
            />
          </div>

          <Input
            id="mov-ref"
            label="Reference / Purchase Invoice #"
            value={form.reference_no}
            onChange={(e) => setForm({ ...form, reference_no: e.target.value })}
          />
          <Input
            id="mov-notes"
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setAdjustModal(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Applying..." : "Apply Stock Movement"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
