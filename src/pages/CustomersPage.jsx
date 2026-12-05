import { useEffect, useState } from "react";
import { Users, Eye } from "lucide-react";
import { supabase } from "../lib/supabase";
import { formatDate, formatINR } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../lib/audit";
import { PageHeader, Card, Badge, Input, Modal, EmptyState } from "../components/ui/UiPrimitives";

export default function CustomersPage() {
  const { user, role } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const loadCustomers = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("customers")
      .select("*, customer_addresses(*), orders(id, order_number, status, total_amount, created_at)")
      .order("created_at", { ascending: false });
    setCustomers(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const toggleStatus = async (c) => {
    const { error } = await supabase
      .from("customers")
      .update({ is_active: !c.is_active })
      .eq("id", c.id);
    if (error) return alert(error.message);
    await logActivity({
      actorId: user?.id,
      actorEmail: user?.email,
      actorRole: role,
      action: c.is_active ? "deactivate_customer" : "activate_customer",
      entityType: "customer",
      entityId: c.id,
    });
    loadCustomers();
  };

  const filtered = customers.filter((c) =>
    `${c.full_name} ${c.email} ${c.phone || ""}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Customers"
        description="View customer directory, saved addresses, order history, and account status."
      />

      <Card className="mb-6">
        <Input
          id="cust-search"
          placeholder="Search customers by name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Card>

      {loading ? (
        <p className="text-sm text-text-muted">Loading customers...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description="Registered and guest customers will appear here."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-muted">
                <tr>
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Contact</th>
                  <th className="pb-3 pr-4">Orders</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-semibold text-text-primary">
                      {c.full_name}
                      {c.is_guest && <span className="ml-2 text-xs font-normal text-text-muted">(Guest)</span>}
                    </td>
                    <td className="py-3 pr-4 text-text-secondary">
                      <div>{c.email}</div>
                      <div className="text-xs text-text-muted">{c.phone || "—"}</div>
                    </td>
                    <td className="py-3 pr-4 text-text-primary">{c.orders?.length || 0}</td>
                    <td className="py-3 pr-4">
                      <button type="button" onClick={() => toggleStatus(c)}>
                        <Badge tone={c.is_active ? "success" : "danger"}>
                          {c.is_active ? "Active" : "Suspended"}
                        </Badge>
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3.5 text-xs font-semibold text-text-primary hover:border-border-strong"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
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
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.full_name || "Customer Details"}
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase text-text-muted">Saved Addresses</h3>
              {(selected.customer_addresses ?? []).length === 0 ? (
                <p className="text-text-muted">No saved addresses.</p>
              ) : (
                <div className="space-y-2">
                  {selected.customer_addresses.map((a) => (
                    <div key={a.id} className="rounded-xl border border-border bg-bg-elevated p-3 text-xs text-text-secondary">
                      <p className="font-semibold text-text-primary">{a.full_name} ({a.phone})</p>
                      <p>{a.line1}{a.line2 ? `, ${a.line2}` : ""}</p>
                      <p>{a.city}, {a.state} — {a.pincode}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase text-text-muted">Order History</h3>
              {(selected.orders ?? []).length === 0 ? (
                <p className="text-text-muted">No orders yet.</p>
              ) : (
                <div className="divide-y divide-border rounded-xl border border-border bg-bg-elevated">
                  {selected.orders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between p-3 text-xs">
                      <div>
                        <p className="font-semibold text-text-primary">{o.order_number}</p>
                        <p className="text-text-muted">{formatDate(o.created_at)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-text-primary">{formatINR(o.total_amount)}</p>
                        <p className="capitalize text-info">{o.status.replace(/_/g, " ")}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
