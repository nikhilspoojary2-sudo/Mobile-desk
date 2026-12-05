import { useEffect, useState } from "react";
import { Headphones, Plus, Send, Users } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatINR } from "../../lib/format";
import { maskEmail, maskPhone } from "../../lib/permissions";
import { logActivity } from "../../lib/audit";
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Input,
  Select,
  Textarea,
  Modal,
  EmptyState,
} from "../../components/ui/UiPrimitives";

export default function StaffSupportPage() {
  const { user, profile, role, hasPermission } = useAuth();
  const [tab, setTab] = useState("tickets");
  const [tickets, setTickets] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    category: "order",
    priority: "medium",
    subject: "",
    message: "",
  });

  const [activeTicket, setActiveTicket] = useState(null);
  const [replies, setReplies] = useState([]);
  const [replyText, setReplyText] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [saving, setSaving] = useState(false);

  const canReply = hasPermission(["support.reply", "support.resolve"]);
  const canResolve = hasPermission("support.resolve");
  const canViewSensitive = hasPermission("customers.view_sensitive");

  const loadData = async () => {
    setLoading(true);
    const promises = [];
    if (hasPermission(["support.view", "support.reply"])) {
      promises.push(
        supabase.from("support_tickets").select("*").order("created_at", { ascending: false }).limit(60)
      );
    } else {
      promises.push(Promise.resolve({ data: [] }));
    }

    if (hasPermission("customers.view")) {
      promises.push(
        supabase
          .from("customers")
          .select("id, full_name, email, phone, is_active, created_at, orders(id, order_number, status, total_amount)")
          .order("created_at", { ascending: false })
          .limit(60)
      );
    } else {
      promises.push(Promise.resolve({ data: [] }));
    }

    const [tRes, cRes] = await Promise.all(promises);
    setTickets(tRes.data ?? []);
    setCustomers(cRes.data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openTicketModal = async (t) => {
    setActiveTicket(t);
    setReplyText("");
    setIsInternal(false);
    const { data } = await supabase
      .from("support_ticket_replies")
      .select("*")
      .eq("ticket_id", t.id)
      .order("created_at", { ascending: true });
    setReplies(data ?? []);
  };

  const createTicket = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const ticketNo = `TKT-${Date.now().toString().slice(-6)}`;
      const { data, error } = await supabase
        .from("support_tickets")
        .insert({
          ticket_number: ticketNo,
          customer_name: ticketForm.customer_name.trim(),
          customer_email: ticketForm.customer_email.trim(),
          customer_phone: ticketForm.customer_phone.trim() || null,
          category: ticketForm.category,
          priority: ticketForm.priority,
          subject: ticketForm.subject.trim(),
          message: ticketForm.message.trim(),
        })
        .select()
        .single();
      if (error) throw error;

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: "create_support_ticket",
        entityType: "support_ticket",
        entityId: data.id,
        details: { ticket_number: ticketNo },
      });

      setNewTicketOpen(false);
      setTicketForm({
        customer_name: "",
        customer_email: "",
        customer_phone: "",
        category: "order",
        priority: "medium",
        subject: "",
        message: "",
      });
      loadData();
    } catch (err) {
      alert(err.message || "Failed to create ticket.");
    } finally {
      setSaving(false);
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("support_ticket_replies").insert({
        ticket_id: activeTicket.id,
        sender_id: user?.id ?? null,
        sender_name: profile?.full_name || user?.email || "Support Staff",
        sender_role: role,
        message: replyText.trim(),
        is_internal_note: isInternal,
      });
      if (error) throw error;

      if (activeTicket.status === "open") {
        await supabase
          .from("support_tickets")
          .update({ status: "in_progress" })
          .eq("id", activeTicket.id);
      }

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: isInternal ? "add_ticket_internal_note" : "reply_support_ticket",
        entityType: "support_ticket",
        entityId: activeTicket.id,
      });

      setReplyText("");
      openTicketModal(activeTicket);
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateTicketStatus = async (nextStatus) => {
    if (!activeTicket) return;
    const updates = { status: nextStatus };
    if (nextStatus === "resolved" || nextStatus === "closed") {
      updates.resolved_by = user?.id ?? null;
      updates.resolved_at = new Date().toISOString();
    }
    const { error } = await supabase.from("support_tickets").update(updates).eq("id", activeTicket.id);
    if (error) return alert(error.message);

    await logActivity({
      actorId: user?.id,
      actorEmail: user?.email,
      actorRole: role,
      action: "update_ticket_status",
      entityType: "support_ticket",
      entityId: activeTicket.id,
      details: { status: nextStatus },
    });

    setActiveTicket({ ...activeTicket, status: nextStatus });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Customer Support & Lookup"
        description="Handle customer enquiries, return/refund tickets, and permission-masked customer order lookups."
        actions={
          canReply && (
            <Button onClick={() => setNewTicketOpen(true)}>
              <Plus className="h-4 w-4" /> Log Enquiry / Ticket
            </Button>
          )
        }
      />

      <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setTab("tickets")}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold ${
            tab === "tickets"
              ? "bg-accent text-white"
              : "border border-border bg-surface text-text-secondary"
          }`}
        >
          <Headphones className="h-4 w-4" /> Support Tickets ({tickets.length})
        </button>
        {hasPermission("customers.view") && (
          <button
            type="button"
            onClick={() => setTab("customers")}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold ${
              tab === "customers"
                ? "bg-accent text-white"
                : "border border-border bg-surface text-text-secondary"
            }`}
          >
            <Users className="h-4 w-4" /> Customer Lookup ({customers.length})
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-text-muted">Loading support workspace...</p>
      ) : tab === "tickets" ? (
        tickets.length === 0 ? (
          <EmptyState
            icon={Headphones}
            title="No support tickets yet"
            description="Log customer enquiries or return requests here."
          />
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-text-muted">
                  <tr>
                    <th className="pb-3 pr-4">Ticket</th>
                    <th className="pb-3 pr-4">Customer</th>
                    <th className="pb-3 pr-4">Category</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {tickets.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 pr-4">
                        <p className="font-mono text-xs text-info">{t.ticket_number}</p>
                        <p className="font-semibold text-text-primary">{t.subject}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="text-text-primary">{t.customer_name}</p>
                        <p className="text-xs text-text-muted">
                          {canViewSensitive ? t.customer_email : maskEmail(t.customer_email)}
                        </p>
                      </td>
                      <td className="py-3 pr-4 capitalize text-text-secondary">{t.category}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          tone={
                            t.status === "resolved" || t.status === "closed"
                              ? "success"
                              : t.status === "open"
                              ? "danger"
                              : "warning"
                          }
                        >
                          {t.status.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Button variant="secondary" className="px-3.5 text-xs" onClick={() => openTicketModal(t)}>
                          Open
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-text-muted">
                <tr>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Contact</th>
                  <th className="pb-3 pr-4">Orders</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-semibold text-text-primary">{c.full_name}</td>
                    <td className="py-3 pr-4 text-xs text-text-secondary">
                      <p>{canViewSensitive ? c.email : maskEmail(c.email)}</p>
                      <p className="text-text-muted">{canViewSensitive ? c.phone || "—" : maskPhone(c.phone)}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      {(c.orders || []).slice(0, 2).map((o) => (
                        <span key={o.id} className="mr-2 font-mono text-info">
                          {o.order_number} ({formatINR(o.total_amount)})
                        </span>
                      ))}
                      {(c.orders || []).length === 0 && "No orders"}
                    </td>
                    <td className="py-3 text-right">
                      <Badge tone={c.is_active ? "success" : "danger"}>
                        {c.is_active ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal: Log Ticket */}
      <Modal open={newTicketOpen} onClose={() => setNewTicketOpen(false)} title="Log Support Enquiry">
        <form onSubmit={createTicket} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="tkt-name"
              label="Customer Name"
              required
              value={ticketForm.customer_name}
              onChange={(e) => setTicketForm({ ...ticketForm, customer_name: e.target.value })}
            />
            <Input
              id="tkt-email"
              label="Customer Email"
              type="email"
              required
              value={ticketForm.customer_email}
              onChange={(e) => setTicketForm({ ...ticketForm, customer_email: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              id="tkt-phone"
              label="Phone (optional)"
              value={ticketForm.customer_phone}
              onChange={(e) => setTicketForm({ ...ticketForm, customer_phone: e.target.value })}
            />
            <Select
              id="tkt-cat"
              label="Category"
              value={ticketForm.category}
              onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
            >
              <option value="order">Order</option>
              <option value="return">Return Request</option>
              <option value="refund">Refund</option>
              <option value="product">Product</option>
              <option value="general">General</option>
            </Select>
            <Select
              id="tkt-prio"
              label="Priority"
              value={ticketForm.priority}
              onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <Input
            id="tkt-subj"
            label="Subject"
            required
            value={ticketForm.subject}
            onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
          />
          <Textarea
            id="tkt-msg"
            label="Message / Enquiry Details"
            rows={4}
            required
            value={ticketForm.message}
            onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setNewTicketOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating..." : "Create Ticket"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: View & Reply Ticket */}
      <Modal
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        title={activeTicket ? `${activeTicket.ticket_number} — ${activeTicket.subject}` : ""}
        maxWidth="max-w-2xl"
      >
        {activeTicket && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-bg-elevated p-4 text-sm">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                <span>
                  From: <strong className="text-text-primary">{activeTicket.customer_name}</strong>
                </span>
                <span>{formatDate(activeTicket.created_at)}</span>
              </div>
              <p className="text-text-secondary">{activeTicket.message}</p>
            </div>

            {canResolve && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-text-muted">Set Status:</span>
                {["open", "in_progress", "waiting_customer", "resolved", "closed"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateTicketStatus(st)}
                    className={`min-h-[36px] rounded-full px-3 text-xs font-semibold capitalize ${
                      activeTicket.status === st
                        ? "bg-accent text-white"
                        : "border border-border bg-bg-elevated text-text-secondary"
                    }`}
                  >
                    {st.replace(/_/g, " ")}
                  </button>
                ))}
              </div>
            )}

            <div className="max-h-56 space-y-2 overflow-y-auto">
              {replies.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl border p-3 text-xs ${
                    r.is_internal_note
                      ? "border-warning/30 bg-warning/10"
                      : "border-border bg-surface"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between text-text-muted">
                    <span className="font-semibold text-text-primary">
                      {r.sender_name} {r.is_internal_note ? "(Internal Note)" : ""}
                    </span>
                    <span>{formatDate(r.created_at)}</span>
                  </div>
                  <p className="text-text-secondary">{r.message}</p>
                </div>
              ))}
            </div>

            {canReply && (
              <form onSubmit={sendReply} className="space-y-3 border-t border-border pt-3">
                <Textarea
                  id="tkt-reply"
                  label="Add Reply or Internal Note"
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write response..."
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-text-secondary">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                    />
                    Internal staff note only
                  </label>
                  <Button type="submit" disabled={saving || !replyText.trim()}>
                    <Send className="h-3.5 w-3.5" /> Send
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
