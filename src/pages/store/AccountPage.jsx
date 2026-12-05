import { useEffect, useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { Plus, Trash2, LogOut, MapPin, Package } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatINR, formatDate } from "../../lib/format";

export default function AccountPage() {
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const [customer, setCustomer] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [addrForm, setAddrForm] = useState({
    full_name: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
  });
  const [savingAddr, setSavingAddr] = useState(false);

  const loadAccount = async () => {
    if (!user?.id) return;
    setLoading(true);
    let { data: cust } = await supabase
      .from("customers")
      .select("*")
      .eq("profile_id", user.id)
      .maybeSingle();

    if (!cust && user.email) {
      const { data: created } = await supabase
        .from("customers")
        .upsert(
          {
            profile_id: user.id,
            full_name: profile?.full_name || user.email.split("@")[0],
            email: user.email.toLowerCase(),
            is_guest: false,
          },
          { onConflict: "email" }
        )
        .select()
        .single();
      cust = created;
    }

    if (cust) {
      setCustomer(cust);
      const [{ data: addrs }, { data: ords }] = await Promise.all([
        supabase.from("customer_addresses").select("*").eq("customer_id", cust.id).order("created_at", { ascending: false }),
        supabase.from("orders").select("*").eq("customer_id", cust.id).order("created_at", { ascending: false }),
      ]);
      setAddresses(addrs ?? []);
      setOrders(ords ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.id) loadAccount();
  }, [user?.id]);

  if (!authLoading && !user) {
    return <Navigate to="/auth" replace />;
  }

  const addAddress = async (e) => {
    e.preventDefault();
    if (!customer) return;
    setSavingAddr(true);
    try {
      const { error } = await supabase.from("customer_addresses").insert({
        customer_id: customer.id,
        ...addrForm,
        is_default: addresses.length === 0,
      });
      if (error) throw error;
      setAddrForm({ full_name: "", phone: "", line1: "", line2: "", city: "", state: "Maharashtra", pincode: "" });
      loadAccount();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingAddr(false);
    }
  };

  const deleteAddress = async (id) => {
    await supabase.from("customer_addresses").delete().eq("id", id);
    loadAccount();
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-info">My Account</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-text-primary">
            {profile?.full_name || user?.email}
          </h1>
          <p className="text-sm text-text-secondary">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-surface px-5 text-sm font-semibold text-text-primary hover:border-border-strong"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-text-muted">Loading account details...</p>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Order History */}
          <div className="lg:col-span-7">
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-text-primary">
              <Package className="h-5 w-5 text-accent" /> Order History
            </h2>
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-bg-elevated p-8 text-center">
                <p className="text-sm text-text-secondary">You have not placed any orders yet.</p>
                <Link to="/shop" className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-white">
                  Start Shopping
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4">
                    <div>
                      <p className="font-semibold text-text-primary">{o.order_number}</p>
                      <p className="text-xs text-text-muted">{formatDate(o.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-text-primary">{formatINR(o.total_amount)}</p>
                      <p className="text-xs capitalize text-info">{o.status.replace(/_/g, " ")}</p>
                    </div>
                    <Link
                      to={`/track?order=${encodeURIComponent(o.order_number)}&email=${encodeURIComponent(user.email)}`}
                      className="inline-flex min-h-[40px] items-center rounded-full border border-border bg-bg-elevated px-4 text-xs font-semibold text-text-primary hover:border-accent"
                    >
                      Track Order
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Addresses */}
          <div className="lg:col-span-5">
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-text-primary">
              <MapPin className="h-5 w-5 text-accent" /> Saved Addresses
            </h2>
            <div className="space-y-3">
              {addresses.map((a) => (
                <div key={a.id} className="flex items-start justify-between rounded-2xl border border-border bg-surface p-4 text-sm">
                  <div>
                    <p className="font-semibold text-text-primary">{a.full_name} · {a.phone}</p>
                    <p className="text-xs text-text-secondary">{a.line1}{a.line2 ? `, ${a.line2}` : ""}</p>
                    <p className="text-xs text-text-secondary">{a.city}, {a.state} — {a.pincode}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAddress(a.id)}
                    aria-label="Delete address"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-danger hover:bg-danger/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={addAddress} className="mt-5 space-y-3 rounded-2xl border border-border bg-surface p-5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-text-primary">
                <Plus className="h-4 w-4 text-accent" /> Add New Address
              </h3>
              <input required placeholder="Full Name" value={addrForm.full_name} onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <input required placeholder="Phone (+91...)" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <input required placeholder="Address Line 1" value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
                <input required placeholder="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              </div>
              <input required placeholder="PIN Code (6 digits)" value={addrForm.pincode} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary" />
              <button
                type="submit"
                disabled={savingAddr}
                className="min-h-[44px] w-full rounded-full bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {savingAddr ? "Saving..." : "Save Address"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
