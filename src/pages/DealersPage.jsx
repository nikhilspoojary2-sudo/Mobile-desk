import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Truck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { PageHeader, Card, Button, Input, Textarea, Badge, Modal, EmptyState } from "../components/ui/UiPrimitives";

const EMPTY_DEALER = {
  company_name: "",
  contact_person: "",
  email: "",
  phone: "",
  gstin: "",
  city: "",
  state: "",
  address: "",
  notes: "",
  is_active: true,
};

export default function DealersPage() {
  const { user, role } = useAuth();
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_DEALER);
  const [saving, setSaving] = useState(false);

  const loadDealers = async () => {
    setLoading(true);
    const { data } = await supabase.from("dealers").select("*").order("company_name");
    setDealers(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadDealers();
  }, []);

  const saveDealer = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        company_name: form.company_name.trim(),
        phone: form.phone.trim(),
        gstin: form.gstin.trim() || null,
        email: form.email.trim() || null,
      };
      if (editing) {
        const { error } = await supabase.from("dealers").update(payload).eq("id", editing.id);
        if (error) throw error;
        await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "update", entityType: "dealer", entityId: editing.id, details: { company_name: payload.company_name } });
      } else {
        const { data, error } = await supabase.from("dealers").insert(payload).select().single();
        if (error) throw error;
        await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "create", entityType: "dealer", entityId: data.id, details: { company_name: payload.company_name } });
      }
      setModalOpen(false);
      loadDealers();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteDealer = async (dealer) => {
    if (!confirm(`Delete dealer "${dealer.company_name}"?`)) return;
    const { error } = await supabase.from("dealers").delete().eq("id", dealer.id);
    if (error) return alert(error.message);
    await logActivity({ actorId: user?.id, actorEmail: user?.email, actorRole: role, action: "delete", entityType: "dealer", entityId: dealer.id });
    loadDealers();
  };

  return (
    <div>
      <PageHeader
        title="Dealers & Suppliers"
        description="Manage wholesalers and distributors supplying Mobiledesk inventory."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setForm(EMPTY_DEALER);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add Dealer
          </Button>
        }
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading dealers...</p>
      ) : dealers.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No dealers added yet"
          description="Add your wholesalers or distributors to link them to products and stock receiving."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-muted">
                <tr>
                  <th className="pb-3 pr-4">Company</th>
                  <th className="pb-3 pr-4">Contact</th>
                  <th className="pb-3 pr-4">GSTIN</th>
                  <th className="pb-3 pr-4">Location</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {dealers.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 pr-4 font-semibold text-text-primary">{d.company_name}</td>
                    <td className="py-3 pr-4 text-text-secondary">
                      <div>{d.contact_person || "—"}</div>
                      <div className="text-xs text-text-muted">{d.phone}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-text-secondary">{d.gstin || "—"}</td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {[d.city, d.state].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={d.is_active ? "success" : "neutral"}>
                        {d.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        aria-label={`Edit ${d.company_name}`}
                        onClick={() => {
                          setEditing(d);
                          setForm({ ...EMPTY_DEALER, ...d });
                          setModalOpen(true);
                        }}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-raised hover:text-text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${d.company_name}`}
                        onClick={() => deleteDealer(d)}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Dealer" : "Add Dealer / Supplier"}
      >
        <form onSubmit={saveDealer} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="dealer-company"
            label="Company Name"
            required
            className="sm:col-span-2"
            value={form.company_name}
            onChange={(e) => setForm({ ...form, company_name: e.target.value })}
          />
          <Input
            id="dealer-contact"
            label="Contact Person"
            value={form.contact_person || ""}
            onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
          />
          <Input
            id="dealer-phone"
            label="Phone Number"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Input
            id="dealer-email"
            label="Email"
            type="email"
            value={form.email || ""}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            id="dealer-gstin"
            label="GSTIN"
            value={form.gstin || ""}
            onChange={(e) => setForm({ ...form, gstin: e.target.value })}
          />
          <Input
            id="dealer-city"
            label="City"
            value={form.city || ""}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
          <Input
            id="dealer-state"
            label="State"
            value={form.state || ""}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
          />
          <Textarea
            id="dealer-address"
            label="Address"
            rows={2}
            className="sm:col-span-2"
            value={form.address || ""}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Dealer"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
