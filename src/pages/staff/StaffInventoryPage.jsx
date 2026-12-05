import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownUp, Lock, Warehouse } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatINR } from "../../lib/format";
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

export default function StaffInventoryPage() {
  const { user, role, hasPermission } = useAuth();
  const [variants, setVariants] = useState([]);
  const [movements, setMovements] = useState([]);
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [adjustModal, setAdjustModal] = useState(false);
  const [form, setForm] = useState({
    variant_id: "",
    movement_type: "purchase",
    quantity: 1,
    reference_no: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const canAdjustStock = hasPermission(["inventory.adjust", "inventory.manage"]);
  const canEditPricing = hasPermission(["products.edit_pricing", "catalog.manage"]);

  const loadData = async () => {
    setLoading(true);
    const [{ data: v }, { data: m }] = await Promise.all([
      supabase
        .from("product_variants")
        .select("*, products(id, name, selling_price, mrp)")
        .order("stock_qty", { ascending: true }),
      supabase
        .from("stock_movements")
        .select("*, product_variants(sku, variant_name, products(name))")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);
    setVariants(v ?? []);
    setMovements(m ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const submitMovement = async (e) => {
    e.preventDefault();
    if (!canAdjustStock) return;
    setSaving(true);
    try {
      const rawQty = Math.abs(Number(form.quantity));
      if (!rawQty) throw new Error("Quantity must be greater than 0.");
      const signedQty =
        form.movement_type === "damaged" || form.movement_type === "order_deduction"
          ? -rawQty
          : rawQty;

      const { error } = await supabase.rpc("adjust_variant_stock", {
        p_variant_id: form.variant_id,
        p_quantity_change: signedQty,
        p_movement_type: form.movement_type,
        p_reference_no: form.reference_no.trim() || null,
        p_notes: form.notes.trim() || null,
        p_dealer_id: null,
        p_actor_id: user?.id ?? null,
      });
      if (error) throw error;

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: "staff_stock_adjustment",
        entityType: "product_variant",
        entityId: form.variant_id,
        details: { movement_type: form.movement_type, quantity_change: signedQty },
      });

      setAdjustModal(false);
      loadData();
    } catch (err) {
      alert(err.message || "Failed to adjust stock.");
    } finally {
      setSaving(false);
    }
  };

  const filteredVariants = useMemo(() => {
    return variants.filter((v) => {
      const isLow = v.stock_qty <= (v.low_stock_threshold ?? 5);
      if (onlyLowStock && !isLow) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        v.sku?.toLowerCase().includes(q) ||
        v.variant_name?.toLowerCase().includes(q) ||
        v.products?.name?.toLowerCase().includes(q)
      );
    });
  }, [variants, onlyLowStock, search]);

  return (
    <div>
      <PageHeader
        title="Inventory & Stock Operations"
        description="Monitor live stock levels, respond to low-stock alerts, and record stock movements."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant={onlyLowStock ? "primary" : "secondary"}
              onClick={() => setOnlyLowStock(!onlyLowStock)}
            >
              <AlertTriangle className="h-4 w-4" />
              {onlyLowStock ? "Showing Low Stock" : "Low-Stock Filter"}
            </Button>
            {canAdjustStock && (
              <Button
                onClick={() => {
                  setForm({
                    variant_id: variants[0]?.id || "",
                    movement_type: "purchase",
                    quantity: 1,
                    reference_no: "",
                    notes: "",
                  });
                  setAdjustModal(true);
                }}
              >
                <ArrowDownUp className="h-4 w-4" /> Record Stock Movement
              </Button>
            )}
          </div>
        }
      />

      {!canEditPricing && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-border bg-bg-elevated px-4 py-3 text-xs text-text-secondary">
          <Lock className="h-4 w-4 text-warning" />
          Pricing edits and product deletion are restricted by your current permissions.
        </div>
      )}

      <Card className="mb-6">
        <Input
          id="inv-search"
          placeholder="Search by product name, variant, or SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Card>

      {loading ? (
        <p className="text-sm text-text-muted">Loading inventory...</p>
      ) : filteredVariants.length === 0 ? (
        <EmptyState
          icon={Warehouse}
          title="No matching variants"
          description="No inventory items match the current filter."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-text-muted">
                  <tr>
                    <th className="pb-3 pr-4">Product / Variant</th>
                    <th className="pb-3 pr-4">SKU</th>
                    <th className="pb-3 pr-4">Selling Price</th>
                    <th className="pb-3 pr-4">Stock</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredVariants.map((v) => {
                    const isLow = v.stock_qty <= (v.low_stock_threshold ?? 5);
                    const sellingPrice = v.selling_price ?? v.products?.selling_price ?? 0;
                    return (
                      <tr key={v.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-text-primary">{v.products?.name || "Product"}</p>
                          <p className="text-xs text-text-muted">{v.variant_name}</p>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-text-secondary">{v.sku}</td>
                        <td className="py-3 pr-4 font-medium">{formatINR(sellingPrice)}</td>
                        <td className="py-3 pr-4 font-bold">{v.stock_qty}</td>
                        <td className="py-3 text-right">
                          <Badge tone={v.stock_qty === 0 ? "danger" : isLow ? "warning" : "success"}>
                            {v.stock_qty === 0 ? "Out of Stock" : isLow ? "Low Stock" : "Healthy"}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 font-display text-base font-bold text-text-primary">
              Recent Stock Movements
            </h2>
            {movements.length === 0 ? (
              <p className="text-sm text-text-muted">No stock movements recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border/60 text-sm">
                {movements.map((m) => (
                  <li key={m.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-text-primary">
                        {m.product_variants?.products?.name} ({m.product_variants?.sku})
                      </p>
                      <p className="text-xs text-text-muted">
                        {m.movement_type.replace(/_/g, " ")} {m.reference_no ? `· Ref: ${m.reference_no}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={m.quantity_change > 0 ? "success" : "danger"}>
                        {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                      </Badge>
                      <span className="text-xs text-text-muted">{formatDate(m.created_at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      <Modal open={adjustModal} onClose={() => setAdjustModal(false)} title="Record Stock Movement">
        <form onSubmit={submitMovement} className="space-y-4">
          <Select
            id="si-var"
            label="Product Variant"
            required
            value={form.variant_id}
            onChange={(e) => setForm({ ...form, variant_id: e.target.value })}
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.products?.name} — {v.variant_name} ({v.sku}) [Qty: {v.stock_qty}]
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              id="si-type"
              label="Movement Type"
              value={form.movement_type}
              onChange={(e) => setForm({ ...form, movement_type: e.target.value })}
            >
              <option value="purchase">Stock Receiving (Purchase)</option>
              <option value="adjustment">Positive Adjustment</option>
              <option value="return_restock">Return Restock</option>
              <option value="damaged">Damaged / Write-off</option>
            </Select>
            <Input
              id="si-qty"
              label="Quantity"
              type="number"
              min="1"
              required
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
          </div>
          <Input
            id="si-ref"
            label="Reference / Invoice # (optional)"
            value={form.reference_no}
            onChange={(e) => setForm({ ...form, reference_no: e.target.value })}
            placeholder="GRN-2026-001"
          />
          <Input
            id="si-notes"
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Batch verified at warehouse"
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setAdjustModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Recording..." : "Save Movement"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
