import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { formatDate } from "../../lib/format";
import { PageHeader, Card, Badge, Button, EmptyState } from "../../components/ui/UiPrimitives";

export default function StaffNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    setNotifications(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAllRead = async () => {
    await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    loadNotifications();
  };

  const markOneRead = async (id) => {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    loadNotifications();
  };

  return (
    <div>
      <PageHeader
        title="Staff Notification Center"
        description="Order assignments, low-stock alerts, support escalations, and task updates."
        actions={
          <Button variant="secondary" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading notifications...</p>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="New order, stock, and task alerts will appear here."
        />
      ) : (
        <Card>
          <ul className="divide-y divide-border/60">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  n.is_read ? "opacity-70" : ""
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={n.type === "low_stock" ? "warning" : "info"}>
                      {n.type.replace(/_/g, " ")}
                    </Badge>
                    <p className="font-semibold text-text-primary">{n.title}</p>
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-accent" />}
                  </div>
                  <p className="mt-1 text-sm text-text-secondary">{n.message}</p>
                  <p className="mt-0.5 text-xs text-text-muted">{formatDate(n.created_at)}</p>
                </div>
                {!n.is_read && (
                  <Button
                    variant="ghost"
                    className="px-3 text-xs"
                    onClick={() => markOneRead(n.id)}
                  >
                    Mark Read
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
