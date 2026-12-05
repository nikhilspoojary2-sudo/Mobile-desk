import { useEffect, useState } from "react";
import { BarChart3, History } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../lib/format";
import { PageHeader, Card, EmptyState } from "../../components/ui/UiPrimitives";

export default function StaffActivityPage() {
  const { user, hasPermission } = useAuth();
  const [logs, setLogs] = useState([]);
  const [perf, setPerf] = useState([]);
  const [loading, setLoading] = useState(true);

  const canViewAll = hasPermission(["activity.view_all", "logs.view"]);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      let query = supabase
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60);

      if (!canViewAll && user?.id) {
        query = query.eq("actor_id", user.id);
      }

      const [{ data: l }, perfRes] = await Promise.all([
        query,
        canViewAll
          ? supabase.rpc("get_staff_performance_summary", { p_days: 30 })
          : Promise.resolve({ data: [] }),
      ]);

      if (!active) return;
      setLogs(l ?? []);
      setPerf(Array.isArray(perfRes.data) ? perfRes.data : []);
      setLoading(false);
    };
    loadData();
    return () => {
      active = false;
    };
  }, [canViewAll, user?.id]);

  return (
    <div>
      <PageHeader
        title={canViewAll ? "Team Activity & Performance" : "My Work History"}
        description={
          canViewAll
            ? "Immutable audit trail and 30-day staff performance summaries."
            : "Your recorded operational actions and timestamps."
        }
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading activity...</p>
      ) : (
        <div className="space-y-6">
          {canViewAll && perf.length > 0 && (
            <Card>
              <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-text-primary">
                <BarChart3 className="h-4 w-4 text-info" /> 30-Day Performance Summary
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase text-text-muted">
                    <tr>
                      <th className="pb-3 pr-4">Staff Member</th>
                      <th className="pb-3 pr-4">Orders Updated</th>
                      <th className="pb-3 pr-4">Shipments</th>
                      <th className="pb-3 pr-4">Tasks Completed</th>
                      <th className="pb-3 pr-4">Tickets Resolved</th>
                      <th className="pb-3 text-right">Total Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {perf.map((row) => (
                      <tr key={row.staff_member_id}>
                        <td className="py-3 pr-4 font-semibold text-text-primary">{row.full_name}</td>
                        <td className="py-3 pr-4">{row.orders_updated}</td>
                        <td className="py-3 pr-4 text-info">{row.shipments_dispatched}</td>
                        <td className="py-3 pr-4 text-success">{row.tasks_completed}</td>
                        <td className="py-3 pr-4">{row.tickets_resolved}</td>
                        <td className="py-3 text-right font-bold">{row.total_actions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {logs.length === 0 ? (
            <EmptyState
              icon={History}
              title="No activity recorded yet"
              description="Operational actions you perform will appear here."
            />
          ) : (
            <Card>
              <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-text-primary">
                <History className="h-4 w-4 text-info" /> Audit Log
              </h2>
              <ul className="divide-y divide-border/60">
                {logs.map((log) => (
                  <li key={log.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-primary">
                        <span className="font-mono text-xs text-info">{log.action}</span> ·{" "}
                        {log.entity_type} {log.entity_id ? `#${log.entity_id.slice(0, 8)}` : ""}
                      </p>
                      <p className="text-xs text-text-muted">
                        {log.actor_email || "System"} ({log.actor_role?.replace(/_/g, " ") || "—"})
                      </p>
                    </div>
                    <span className="text-xs text-text-muted">{formatDate(log.created_at)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
