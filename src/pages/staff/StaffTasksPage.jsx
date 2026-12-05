import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, Clock, Plus } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../lib/format";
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

export default function StaffTasksPage() {
  const { user, staffMember, role, hasPermission } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    assigned_to: "",
    priority: "medium",
    due_date: "",
  });
  const [saving, setSaving] = useState(false);

  const canManageTasks = hasPermission("tasks.manage");

  const loadTasks = async () => {
    setLoading(true);
    let query = supabase
      .from("staff_tasks")
      .select("*, staff_members(id, role, profiles(full_name, email))")
      .order("created_at", { ascending: false });

    if (!canManageTasks && staffMember?.id) {
      query = query.eq("assigned_to", staffMember.id);
    }

    const [{ data: t }, staffRes] = await Promise.all([
      query,
      canManageTasks
        ? supabase.from("staff_members").select("id, profiles(full_name, email)").eq("is_active", true)
        : Promise.resolve({ data: [] }),
    ]);

    setTasks(t ?? []);
    setStaffList(staffRes.data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadTasks();
  }, [canManageTasks, staffMember?.id]);

  const updateStatus = async (task, nextStatus) => {
    const updates = {
      status: nextStatus,
      completed_at: nextStatus === "completed" ? new Date().toISOString() : null,
    };
    const { error } = await supabase.from("staff_tasks").update(updates).eq("id", task.id);
    if (error) return alert(error.message);

    await logActivity({
      actorId: user?.id,
      actorEmail: user?.email,
      actorRole: role,
      action: "update_task_status",
      entityType: "staff_task",
      entityId: task.id,
      details: { title: task.title, status: nextStatus },
    });
    loadTasks();
  };

  const createTask = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("staff_tasks")
        .insert({
          title: form.title.trim(),
          description: form.description.trim() || null,
          assigned_to: form.assigned_to || null,
          assigned_by: user?.id ?? null,
          priority: form.priority,
          due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
        })
        .select()
        .single();
      if (error) throw error;

      if (form.assigned_to) {
        await supabase.from("notifications").insert({
          type: "system",
          title: "New Task Assigned",
          message: form.title.trim(),
          entity_type: "staff_task",
          entity_id: data.id,
          target_staff_id: form.assigned_to,
        });
      }

      await logActivity({
        actorId: user?.id,
        actorEmail: user?.email,
        actorRole: role,
        action: "create_staff_task",
        entityType: "staff_task",
        entityId: data.id,
      });

      setModalOpen(false);
      setForm({ title: "", description: "", assigned_to: "", priority: "medium", due_date: "" });
      loadTasks();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Assigned Tasks"
        description={
          canManageTasks
            ? "Assign operational tasks to team members and track completion."
            : "View your assigned tasks and update progress."
        }
        actions={
          canManageTasks && (
            <Button
              onClick={() => {
                setForm({
                  title: "",
                  description: "",
                  assigned_to: staffList[0]?.id || "",
                  priority: "medium",
                  due_date: "",
                });
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Assign Task
            </Button>
          )
        }
      />

      {loading ? (
        <p className="text-sm text-text-muted">Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No tasks found"
          description="You have no assigned tasks right now."
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => (
            <Card key={t.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-text-primary">{t.title}</h3>
                  <Badge
                    tone={
                      t.priority === "urgent" || t.priority === "high"
                        ? "danger"
                        : t.priority === "medium"
                        ? "warning"
                        : "neutral"
                    }
                  >
                    {t.priority}
                  </Badge>
                  <Badge
                    tone={
                      t.status === "completed"
                        ? "success"
                        : t.status === "in_progress"
                        ? "info"
                        : "warning"
                    }
                  >
                    {t.status.replace(/_/g, " ")}
                  </Badge>
                </div>
                {t.description && <p className="mt-1 text-sm text-text-secondary">{t.description}</p>}
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-text-muted">
                  {canManageTasks && (
                    <span>
                      Assignee:{" "}
                      {t.staff_members?.profiles?.full_name ||
                        t.staff_members?.profiles?.email ||
                        "Unassigned"}
                    </span>
                  )}
                  {t.due_date && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> Due {formatDate(t.due_date)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {t.status === "pending" && (
                  <Button
                    variant="secondary"
                    className="px-4 text-xs"
                    onClick={() => updateStatus(t, "in_progress")}
                  >
                    Start Task
                  </Button>
                )}
                {t.status !== "completed" && (
                  <Button
                    className="px-4 text-xs"
                    onClick={() => updateStatus(t, "completed")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark Complete
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Assign New Task">
        <form onSubmit={createTask} className="space-y-4">
          <Input
            id="st-task-title"
            label="Task Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <Textarea
            id="st-task-desc"
            label="Instructions"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              id="st-task-staff"
              label="Assign To"
              value={form.assigned_to}
              onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
            >
              <option value="">Unassigned</option>
              {staffList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.profiles?.full_name || m.profiles?.email}
                </option>
              ))}
            </Select>
            <Select
              id="st-task-prio"
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
            <Input
              id="st-task-due"
              label="Due Date"
              type="datetime-local"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Assigning..." : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
