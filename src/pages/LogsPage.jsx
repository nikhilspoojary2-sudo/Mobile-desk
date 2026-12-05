import { useEffect, useState } from "react";
import { Bell, CheckCheck, ShieldAlert } from "lucide-react";
import { supabase } from "../lib/supabase";
import { formatDate } from "../lib/format";
import { PageHeader, Card, Badge, Button } from "../components/ui/UiPrimitives";

export default function LogsPage() {
  const [notifications, setNotifications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const [{ data: n }, { data: l }] = await Promise.all([
      supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(30),
      supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(50),
    ]);
    setNotifications(n ?? []);
    setLogs(l ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const markAllRead = async () => {
    await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Notifications & Activity Logs"
        description="Real-time low-stock/order alerts and immutable staff audit trail."
        actions={
          <Button variant="secondary" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading alerts &amp; logs...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
              <Bell className="h-4 w-4 text-warning" /> Admin Notifications
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-text-muted">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {notifications.map((n) => (
                  <li key={n.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={n.type === "low_stock" ? "warning" : "info"}>
                        {n.type.replace(/_/g, " ")}
                      </Badge>
                      {!n.is_read && <span className="h-2 w-2 rounded-full bg-accent" />}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-text-primary">{n.title}</p>
                    <p className="mt-0.5 text-xs text-text-secondary">{n.message}</p>
                    <p className="mt-1 text-[11px] text-text-muted">{formatDate(n.created_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="lg:col-span-7">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
              <ShieldAlert className="h-4 w-4 text-info" /> Staff Activity Audit Log
            </h2>
            {logs.length === 0 ? (
              <p className="text-sm text-text-muted">No activity recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border uppercase text-text-muted">
                    <tr>
                      <th className="pb-2.5 pr-3">Time</th>
                      <th className="pb-2.5 pr-3">Actor</th>
                      <th className="pb-2.5 pr-3">Action</th>
                      <th className="pb-2.5">Entity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {logs.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2.5 pr-3 text-text-muted">{formatDate(l.created_at)}</td>
                        <td className="py-2.5 pr-3 text-text-secondary">
                          {l.actor_email || "System"}
                          {l.actor_role && <span className="ml-1 text-text-muted">({l.actor_role})</span>}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-text-primary">{l.action}</td>
                        <td className="py-2.5 text-text-secondary">
                          {l.entity_type} {l.entity_id ? `#${l.entity_id.slice(0, 8)}` : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
